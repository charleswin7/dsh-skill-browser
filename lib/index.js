/**
 * dsh-skill-browser — host half.
 *
 * Registers a single read-only HTTP route `/skill-browser/browse` that returns
 * every installed skill as JSON, grouped into `global` (user / preset / bundled
 * / runtime skills) and `workspaces` (per-workspace project skills), each with
 * the skill's on-disk directory so the client can open it.
 *
 * The data comes from the authoritative host `skills` service plus the
 * `workspaceRegistry` and `agentPresets` services, so the result matches the
 * catalog the agent itself sees.
 */

export const inject = ['webServer']

function sortByName(a, b) {
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
}

function rowOf(s, fromLabel) {
  let dir = null
  const rb = s && s.resourceBase
  if (rb && rb.kind === 'directory') dir = rb.path
  const userish = s && (s.source === 'user-dsh' || s.source === 'user-agents' || s.source === 'runtime')
  return {
    name: s.name,
    description: s.description || '',
    whenToUse: s.whenToUse || null,
    source: s.source,
    provider: s.provider,
    from: userish ? null : (fromLabel || null),
    dir: dir
  }
}

async function browseSkills(ctx) {
  const result = { global: [], workspaces: [] }
  const skills = ctx.get('skills')
  if (skills === undefined) return result

  const agentPresets = ctx.get('agentPresets')
  const workspaceRegistry = ctx.get('workspaceRegistry')
  const agents = ctx.get('agents')

  // Collect scope views: the current initiating agent (best effort) plus every
  // preset's standing scope key, so preset-bundled skills are all discovered.
  const scopes = []
  const seen = new Set()
  function addScope(scope, label) {
    if (scope === undefined || scope === null) return
    if (seen.has(scope)) return
    seen.add(scope)
    scopes.push({ scope, label })
  }

  const agent = agents && typeof agents.currentInitiator === 'function' ? agents.currentInitiator() : undefined
  if (agent !== undefined) addScope(agent, null)

  if (agentPresets && typeof agentPresets.list === 'function') {
    let presets = []
    try { presets = await agentPresets.list() } catch (e) { presets = [] }
    for (const p of presets || []) {
      const id = p && p.id
      if (typeof id !== 'string') continue
      let key
      try { key = await agentPresets.standingKeyFor(id) } catch (e) { key = undefined }
      addScope(key, (p.name || id))
    }
  }

  if (scopes.length === 0) scopes.push({ scope: undefined, label: null })

  // Global skills: non-project skills across every scope, deduplicated by name.
  const globalMap = new Map()
  for (const entry of scopes) {
    let list
    try { list = await skills.list({ scope: entry.scope }) } catch (e) { continue }
    for (const s of list || []) {
      if (s.source === 'project-dsh' || s.source === 'project-agents') continue
      if (globalMap.has(s.name)) continue
      globalMap.set(s.name, rowOf(s, entry.label))
    }
  }
  result.global = Array.from(globalMap.values()).sort(sortByName)

  // Workspace skills: project skills resolved per workspace cwd.
  const workspaces = workspaceRegistry && typeof workspaceRegistry.list === 'function' ? workspaceRegistry.list() : []
  const projectScope = scopes.length > 0 ? scopes[0].scope : undefined
  for (const ws of workspaces || []) {
    const path = ws && ws.path
    if (typeof path !== 'string') continue
    let rows = []
    try {
      const list = await skills.list({ scope: projectScope, cwd: path })
      rows = (list || [])
        .filter((s) => s.source === 'project-dsh' || s.source === 'project-agents')
        .map((s) => rowOf(s, null))
    } catch (e) { rows = [] }
    result.workspaces.push({
      id: ws.id ? String(ws.id) : '',
      title: ws.title || path,
      path: path,
      skills: rows
    })
  }

  return result
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(body))
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/skill-browser/browse',
    handler: async (req, res) => {
      if (req.method !== 'GET') {
        sendJson(res, 405, { ok: false, error: { code: 'method-error', message: 'method not allowed' } })
        return
      }
      try {
        sendJson(res, 200, { ok: true, ...(await browseSkills(ctx)) })
      } catch (error) {
        sendJson(res, 500, { ok: false, error: { code: 'internal', message: String((error && error.message) || error) } })
      }
    }
  }), 'dsh-skill-browser: /skill-browser/browse route')
}
