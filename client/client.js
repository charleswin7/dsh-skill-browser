window.__ModuleLoader__.load({
	id: "dsh-skill-browser",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

		var React = require("react");

		const CSS = [
			".skill-browser{display:flex;flex-direction:column;gap:16px;padding:4px 0}",
			".skill-browser__head{display:flex;align-items:center;gap:12px}",
			".skill-browser__title{font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary)}",
			".skill-browser__count{font-size:12px;color:var(--dsw-alias-label-tertiary)}",
			".skill-browser__spacer{flex:1}",
			".skill-browser__refresh{border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);padding:4px 10px;border-radius:6px;cursor:pointer;font-size:12px}",
			".skill-browser__refresh:hover{background:var(--dsw-alias-interactive-bg-hover)}",
			".skill-browser__body{display:flex;flex-direction:column;gap:12px}",
			".skill-browser__group-title{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--dsw-alias-label-secondary);margin:0}",
			".skill-browser__list{display:flex;flex-direction:column;gap:8px}",
			".skill-browser__row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1)}",
			".skill-browser__row-main{min-width:0;display:flex;flex-direction:column;gap:4px}",
			".skill-browser__row-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
			".skill-browser__name{font-weight:600;color:var(--dsw-alias-label-primary);font-size:13px}",
			".skill-browser__badge{font-size:10px;line-height:1;padding:2px 6px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);white-space:nowrap}",
			".skill-browser__desc{font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.4}",
			".skill-browser__dir{font-size:11px;color:var(--dsw-alias-label-tertiary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;word-break:break-all;cursor:pointer}",
			".skill-browser__dir:hover{color:var(--dsw-alias-brand-primary)}",
			".skill-browser__open{flex:none;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-brand-primary);padding:4px 10px;border-radius:6px;cursor:pointer;font-size:12px;white-space:nowrap}",
			".skill-browser__open:hover{background:var(--dsw-alias-interactive-bg-hover)}",
			".skill-browser__ws{display:flex;flex-direction:column;gap:8px}",
			".skill-browser__ws-head{display:flex;align-items:center;justify-content:space-between;gap:12px}",
			".skill-browser__ws-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}",
			".skill-browser__ws-path{font-size:11px;color:var(--dsw-alias-label-tertiary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer;word-break:break-all;text-align:right}",
			".skill-browser__ws-path:hover{color:var(--dsw-alias-brand-primary);text-decoration:underline}",
			".skill-browser__empty{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:8px 2px}",
			".skill-browser__error{font-size:12px;color:var(--dsw-alias-state-error-primary);padding:8px 2px}",
			".skill-browser__loading{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:8px 2px}"
		].join("");

		function sourceLabel(s) {
			switch (s.source) {
				case "user-dsh": return "用户全局";
				case "user-agents": return "用户 Agents";
				case "runtime": return "运行时";
				case "custom": return s.from ? ("预设 " + s.from) : "预设";
				case "bundled": return "内置";
				case "project-dsh": return "工作区";
				case "project-agents": return "工作区 Agents";
				default: return String(s.source || "");
			}
		}

		function SkillRow(props) {
			const s = props.skill;
			const openPath = props.openPath;
			const children = [
				React.createElement("div", { className: "skill-browser__row-main", key: "main" },
					React.createElement("div", { className: "skill-browser__row-title" },
						React.createElement("span", { className: "skill-browser__name" }, s.name),
						React.createElement("span", { className: "skill-browser__badge" }, sourceLabel(s))
					),
					s.description ? React.createElement("div", { className: "skill-browser__desc" }, s.description) : null,
					s.dir ? React.createElement("div", { className: "skill-browser__dir", title: s.dir, onClick: function () { openPath(s.dir); } }, s.dir) : null
				)
			];
			if (s.dir) {
				children.push(React.createElement("button", { className: "skill-browser__open", key: "open", onClick: function () { openPath(s.dir); } }, "打开目录"));
			}
			return React.createElement("div", { className: "skill-browser__row" }, children);
		}

		function SkillsView(props) {
			const openPath = props.openPath;
			const [view, setView] = React.useState({ loading: true, error: null, data: null });

			function reload() {
				setView({ loading: true, error: null, data: null });
				fetch("/skill-browser/browse", { headers: { accept: "application/json" } })
					.then(function (r) { return r.json(); })
					.then(function (data) {
						if (data && data.ok === false) throw new Error((data.error && data.error.message) || "scan failed");
						setView({ loading: false, error: null, data: data });
					})
					.catch(function (err) { setView({ loading: false, error: String((err && err.message) || err), data: null }); });
			}

			React.useEffect(function () { reload(); }, []);

			const headChildren = [
				React.createElement("div", { className: "skill-browser__title", key: "title" }, "Skills")
			];
			if (!view.loading && view.data) {
				const wsList = view.data.workspaces || [];
				let total = view.data.global ? view.data.global.length : 0;
				for (let i = 0; i < wsList.length; i += 1) total += wsList[i].skills ? wsList[i].skills.length : 0;
				headChildren.push(React.createElement("div", { className: "skill-browser__count", key: "count" }, "共 " + total + " 个"));
			}
			headChildren.push(React.createElement("div", { className: "skill-browser__spacer", key: "spacer" }));
			headChildren.push(React.createElement("button", { className: "skill-browser__refresh", key: "refresh", onClick: reload }, "刷新"));

			let body;
			if (view.loading) {
				body = React.createElement("div", { className: "skill-browser__loading" }, "正在扫描本机 skills…");
			} else if (view.error) {
				body = React.createElement("div", { className: "skill-browser__error" }, "扫描失败：" + view.error);
			} else {
				const data = view.data || { global: [], workspaces: [] };
				const sections = [];

				sections.push(React.createElement("div", { className: "skill-browser__group-title", key: "g-title" }, "全局 Skills"));
				const globalList = data.global || [];
				sections.push(globalList.length > 0
					? React.createElement("div", { className: "skill-browser__list", key: "g-list" },
						globalList.map(function (s) { return React.createElement(SkillRow, { key: s.name, skill: s, openPath: openPath }); })
					)
					: React.createElement("div", { className: "skill-browser__empty", key: "g-empty" }, "未发现全局 skills")
				);

				const ws = data.workspaces || [];
				if (ws.length > 0) {
					sections.push(React.createElement("div", { className: "skill-browser__group-title", key: "w-title" }, "工作区 Skills"));
					ws.forEach(function (w, i) {
						sections.push(
							React.createElement("div", { className: "skill-browser__ws", key: "ws-" + i },
								React.createElement("div", { className: "skill-browser__ws-head" },
									React.createElement("span", { className: "skill-browser__ws-title" }, w.title),
									React.createElement("span", { className: "skill-browser__ws-path", title: w.path, onClick: function () { openPath(w.path); } }, w.path)
								),
								(w.skills && w.skills.length > 0)
									? React.createElement("div", { className: "skill-browser__list" },
										w.skills.map(function (s) { return React.createElement(SkillRow, { key: s.name, skill: s, openPath: openPath }); })
									)
									: React.createElement("div", { className: "skill-browser__empty" }, "此工作区暂无 skills")
							)
						);
					});
				}

				body = React.createElement("div", { className: "skill-browser__body" }, sections);
			}

			return React.createElement("div", { className: "skill-browser" },
				React.createElement("div", { className: "skill-browser__head" }, headChildren),
				body
			);
		}

		const inject = ["slots", "workspaces"];

		function apply(ctx) {
			const styleId = "dsh-skill-browser";
			if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=\"" + styleId + "\"]") === null) {
				const tag = document.createElement("style");
				tag.dataset.plugin = "dsh-skill-browser";
				tag.dataset.pluginCss = styleId;
				tag.textContent = CSS;
				document.head.appendChild(tag);
			}

			function openPath(dir) {
				if (!dir) return;
				if (ctx.workspaces && typeof ctx.workspaces.openPath === "function") {
					Promise.resolve(ctx.workspaces.openPath(dir)).catch(function () {});
				}
			}

			ctx.slots.inject("settings.section", function () {
				return ctx.slots.register(
					{ name: "settings.section", id: "skills", order: 30, label: "Skills" },
					function () { return React.createElement(SkillsView, { openPath: openPath }); }
				);
			});
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
