// Only mounted in V8-owned same-origin documents. Preserve tool layout,
// domain colours, status indicators, data handlers and accessible controls.
const groups = {
 bg:'bg vaos-bg shell-canvas u-canvas shell-stage',
 surface:'surface panel vaos-surface vaos-panel shell-surface u-surface',
 raised:'raised vaos-elevated surface2 surface-2 shell-raised u-raised shell-accent-bg',
 edge:'edge vaos-line border line shell-line u-border',
 text:'text vaos-ink shell-text u-text',
 muted:'muted vaos-muted shell-muted u-muted',
 accent:'accent vaos-accent vaos-focus vaos-accent-hover shell-accent u-accent u-focus',
};
export function applyWorkspaceTheme(child) {
 if (!child?.head || child.getElementById('v8-workspace-theme')) return;
 const parent=child.defaultView.parent;
 const tokens=parent.getComputedStyle(parent.document.documentElement);
 const aliases=Object.entries(groups).map(([token,names])=>{
   const value=tokens.getPropertyValue('--'+token).trim();
   return value ? names.split(' ').map(name=>'--'+name+':'+value+'!important;').join('') : '';
 }).join('\n');
 const style=child.createElement('style');
 style.id='v8-workspace-theme';
 style.textContent=`
 @layer v8Workspace {
 html:root,html:root body {
   ${aliases}
   --shell-rail-width:0px!important;
   --shell-font:Inter,"Segoe UI",sans-serif!important;
   --u-font:var(--shell-font)!important;
   --vaos-font:var(--shell-font)!important;
   transition:none!important;
   color-scheme:dark!important;
   background:var(--bg)!important;color:var(--text)!important;
   font:14px/1.5 var(--shell-font)!important;
 }
 html:root body.vaos-shell[data-vaos-view] {
   display:block!important;padding:0!important;margin:0!important;
 }
 html:root body :is(.workbench-v2-breadcrumb,[data-workspace-search-trigger],.vaos-primary-nav,.task-domain-nav,.va-app-brand,.topbar>.brand,.vaos-workspace-menu),
 html:root body :is(#vaos-theme-select,label[for=vaos-theme-select]) {display:none!important}
 html:root body.knowledge-workspace {--gold:var(--accent)!important;min-width:0!important}
 html:root body.knowledge-workspace :is(.graph-stage,.universe-stage){background:radial-gradient(ellipse at center,#142c3c,var(--bg) 75%)!important}
 html:root body.knowledge-workspace .graph-stage:before{background-image:linear-gradient(#b4ddeb0a 1px,transparent 1px),linear-gradient(90deg,#b4ddeb0a 1px,transparent 1px)!important;background-size:28px 28px!important}
 html:root body [data-vaos-header] {
   position:static!important;width:auto!important;height:auto!important;
   min-height:0!important;background:var(--bg)!important;
   padding:4px 12px!important;border:0!important;box-shadow:none!important;
 }
 html:root body.vaos-shell main {
   width:100%!important;max-width:none!important;margin:0!important;
   padding:clamp(8px,1.4vw,18px)!important;box-sizing:border-box!important;
 }
 html:root body :is(.workbench-v2-tools,.panel,.card,.va-card,.hero,.toolbar,.app-header,.stage-tabs,
 .source-panel,.explorer,.inspector,.universe,.universe-head,.universe-chat,
 .universe-inspector,.universe-tools,.knowledge-search,.hub,[class$="-panel"],[class$="-card"]) {
   background:var(--surface)!important;color:var(--text)!important;
   border-color:var(--edge)!important;border-radius:12px!important;box-shadow:none!important;
 }
 html:root body :is(h1,h2,h3,h4){font-family:var(--shell-font)!important;color:var(--text)!important;letter-spacing:normal!important}
 html:root body h1{font-size:clamp(19px,2vw,26px)!important;line-height:1.25!important}
 html:root body :is(.eyebrow,.universe-kicker,a[href]){color:var(--accent)!important}
 html:root body :is(button,select,textarea,input:not([type=checkbox],[type=radio],[type=range],[type=color])) {
   font-family:var(--shell-font)!important;background:var(--raised)!important;
   border:1px solid var(--edge)!important;color:var(--text)!important;border-radius:7px!important;
 }
 html:root body button:is(:hover:not(:disabled),.active,[aria-pressed=true],[aria-selected=true]){
   background:#203d50!important;border-color:var(--accent)!important;color:var(--accent)!important;
 }
 html:root body :focus-visible{outline:2px solid var(--accent)!important;outline-offset:2px}
 html:root body button:disabled{opacity:.55!important}
 }
 `;
 child.head.append(style);
}
