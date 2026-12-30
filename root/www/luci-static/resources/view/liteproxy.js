'use strict';
'require view';
'require rpc';
'require ui';

var callGetState = rpc.declare({ object: 'luci.liteproxy', method: 'get_state' });
var callSetEnabled = rpc.declare({ object: 'luci.liteproxy', method: 'set_enabled', params: ['enabled'] });
var callSetMode = rpc.declare({ object: 'luci.liteproxy', method: 'set_mode', params: ['mode'] });
var callSelectNode = rpc.declare({ object: 'luci.liteproxy', method: 'select_node', params: ['id'] });
var callImportNodes = rpc.declare({ object: 'luci.liteproxy', method: 'import_nodes', params: ['text', 'group'] });
var callSetNodeGroup = rpc.declare({ object: 'luci.liteproxy', method: 'set_node_group', params: ['id', 'group'] });
var callRenameGroup = rpc.declare({ object: 'luci.liteproxy', method: 'rename_group', params: ['old_name', 'new_name'] });
var callDeleteNode = rpc.declare({ object: 'luci.liteproxy', method: 'delete_node', params: ['id'] });
var callAddSub = rpc.declare({ object: 'luci.liteproxy', method: 'add_subscription', params: ['name', 'url'] });
var callUpdateSub = rpc.declare({ object: 'luci.liteproxy', method: 'update_subscription', params: ['id'] });
var callDeleteSub = rpc.declare({ object: 'luci.liteproxy', method: 'delete_subscription', params: ['id'] });
var callSaveDns = rpc.declare({ object: 'luci.liteproxy', method: 'save_dns', params: ['dns'] });
var callSaveRules = rpc.declare({ object: 'luci.liteproxy', method: 'save_rules', params: ['rulesets', 'custom_rules', 'final_action'] });
var callImportRules = rpc.declare({ object: 'luci.liteproxy', method: 'import_rules', params: ['text'] });
var callImportGithubRule = rpc.declare({ object: 'luci.liteproxy', method: 'import_github_rule', params: ['url', 'name', 'action', 'import_mode'] });
var callApplyPreset = rpc.declare({ object: 'luci.liteproxy', method: 'apply_preset', params: ['preset'] });
var callUpdateRulesets = rpc.declare({ object: 'luci.liteproxy', method: 'update_rulesets' });
var callSaveSettings = rpc.declare({ object: 'luci.liteproxy', method: 'save_settings', params: ['settings'] });
var callTestDelays = rpc.declare({ object: 'luci.liteproxy', method: 'test_delays' });
var callCheckConn = rpc.declare({ object: 'luci.liteproxy', method: 'check_connectivity' });
var callGetLogs = rpc.declare({ object: 'luci.liteproxy', method: 'get_logs' });
var callCheckCoreUpdate = rpc.declare({ object: 'luci.liteproxy', method: 'check_core_update', params: ['channel'] });
var callUpdateCore = rpc.declare({ object: 'luci.liteproxy', method: 'update_core', params: ['channel'] });
var callUpdatePlugin = rpc.declare({ object: 'luci.liteproxy', method: 'update_plugin' });

var GITHUB_CATALOG = [
	{ group: 'MetaCubeX (.mrs 极省内存)', items: [
		{ name: 'Netflix', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/netflix.mrs' },
		{ name: 'Disney+', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/disney.mrs' },
		{ name: 'TikTok', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/tiktok.mrs' },
		{ name: 'Spotify', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/spotify.mrs' },
		{ name: 'Twitter / X', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/twitter.mrs' },
		{ name: 'Discord', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/discord.mrs' },
		{ name: 'Steam', action: 'DIRECT', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/steam@cn.mrs' },
		{ name: 'Microsoft', action: 'DIRECT', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/microsoft@cn.mrs' },
		{ name: 'PayPal', action: 'PROXY', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/paypal.mrs' },
		{ name: 'Bilibili', action: 'DIRECT', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/bilibili.mrs' },
		{ name: '广告拦截 (全量)', action: 'REJECT', url: 'https://github.com/MetaCubeX/meta-rules-dat/blob/meta/geo/geosite/category-ads-all.mrs' }
	]},
	{ group: 'blackmatrix7 / ACL4SSR (小火箭经典 .list)', items: [
		{ name: 'OpenAI (bm7)', action: 'PROXY', url: 'https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Shadowrocket/OpenAI/OpenAI.list' },
		{ name: 'Claude (bm7)', action: 'PROXY', url: 'https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Shadowrocket/Claude/Claude.list' },
		{ name: 'Gemini (bm7)', action: 'PROXY', url: 'https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Shadowrocket/Gemini/Gemini.list' },
		{ name: 'GlobalMedia (bm7)', action: 'PROXY', url: 'https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Shadowrocket/GlobalMedia/GlobalMedia.list' },
		{ name: 'Apple (bm7)', action: 'DIRECT', url: 'https://github.com/blackmatrix7/ios_rule_script/blob/master/rule/Shadowrocket/Apple/Apple.list' },
		{ name: 'ACL4SSR BanAD', action: 'REJECT', url: 'https://github.com/ACL4SSR/ACL4SSR/blob/master/Clash/BanAD.list' },
		{ name: 'ACL4SSR ProxyMedia', action: 'PROXY', url: 'https://github.com/ACL4SSR/ACL4SSR/blob/master/Clash/ProxyMedia.list' }
	]}
];

function linesToArray(str) {
	return (str || '').split(/\r?\n/).map(function(s) { return s.trim(); }).filter(Boolean);
}

function fmtSize(bytes) {
	if (!bytes || bytes <= 0) return '未缓存';
	if (bytes < 1024) return bytes + ' B';
	if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
	return (bytes / 1048576).toFixed(2) + ' MB';
}

function fmtTime(ts) {
	if (!ts) return '-';
	return new Date(ts * 1000).toLocaleString();
}

function toast(msg, isErr) {
	var box = document.getElementById('lp-toast-box');
	if (!box) {
		box = E('div', { id: 'lp-toast-box', class: 'lp-toast-box' });
		document.body.appendChild(box);
	}
	var item = E('div', {
		class: 'lp-toast ' + (isErr ? 'err' : 'ok'),
		click: function() { if (item.parentNode) item.parentNode.removeChild(item); }
	}, msg);
	box.appendChild(item);
	setTimeout(function() {
		item.style.opacity = '0';
		item.style.transform = 'translateY(-6px)';
		setTimeout(function() { if (item.parentNode) item.parentNode.removeChild(item); }, 220);
	}, isErr ? 4500 : 2200);
}

function detectDarkTheme() {
	try {
		var el = document.querySelector('.main-right') || document.querySelector('#maincontent') || document.body;
		var bg = window.getComputedStyle(el).backgroundColor || '';
		var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?/);
		if (m && (m[4] === undefined || parseFloat(m[4]) > 0.1)) {
			var lum = 0.299 * (+m[1]) + 0.587 * (+m[2]) + 0.114 * (+m[3]);
			return lum < 130;
		}
		var bodyBg = window.getComputedStyle(document.body).backgroundColor || '';
		var mb = bodyBg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
		if (mb) {
			var blum = 0.299 * (+mb[1]) + 0.587 * (+mb[2]) + 0.114 * (+mb[3]);
			return blum < 130;
		}
	} catch (e) {}
	return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

return view.extend({
	state: null,
	runtime: null,
	activeTab: 'nodes',
	rootEl: null,
	connResults: null,
	logText: '',
	coreCheckInfo: null,
	coreChannel: 'stable',
	collapsedGroups: null,

	loadCollapsed: function() {
		if (this.collapsedGroups) return this.collapsedGroups;
		try {
			this.collapsedGroups = JSON.parse(window.localStorage.getItem('lp_collapsed_groups') || '{}') || {};
		} catch (e) {
			this.collapsedGroups = {};
		}
		return this.collapsedGroups;
	},

	saveCollapsed: function() {
		try {
			window.localStorage.setItem('lp_collapsed_groups', JSON.stringify(this.collapsedGroups || {}));
		} catch (e) {}
	},

	load: function() {
		return callGetState();
	},

	injectStyles: function() {
		var old = document.getElementById('liteproxy-styles');
		if (old) old.remove();
		var css = [
			'.lp-wrap { max-width: 960px; margin: 0 auto; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.5; }',
			'.lp-wrap.lp-dark { --lp-card: #1d222b; --lp-card2: #151921; --lp-border: #2d3544; --lp-text: #f1f5f9; --lp-muted: #94a3b8; --lp-input: #12161e; --lp-btn: #273041; --lp-btn-hover: #323e54; --lp-pill: #283142; --lp-seg: #12161e; --lp-node-sel: rgba(59,130,246,0.16); --lp-switch-off: #3f4b5f; --lp-shadow: 0 4px 18px rgba(0,0,0,0.32); }',
			'.lp-wrap.lp-light { --lp-card: #ffffff; --lp-card2: #f8fafc; --lp-border: #e2e8f0; --lp-text: #0f172a; --lp-muted: #64748b; --lp-input: #f8fafc; --lp-btn: #f1f5f9; --lp-btn-hover: #e2e8f0; --lp-pill: #f1f5f9; --lp-seg: #eef2f7; --lp-node-sel: rgba(37,99,235,0.08); --lp-switch-off: #cbd5e1; --lp-shadow: 0 2px 12px rgba(15,23,42,0.06); }',
			'.lp-wrap, .lp-wrap * { box-sizing: border-box; }',
			'.lp-wrap { color: var(--lp-text) !important; }',
			'.lp-wrap .lp-card { background: var(--lp-card) !important; border: 1px solid var(--lp-border) !important; border-radius: 14px; padding: 18px 20px; margin-bottom: 14px; box-shadow: var(--lp-shadow); color: var(--lp-text) !important; }',
			'.lp-wrap h2.lp-title, .lp-wrap h3.lp-sec-title { background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; color: var(--lp-text) !important; width: auto !important; display: inline-block !important; }',
			'.lp-wrap h2.lp-title { font-size: 20px !important; font-weight: 700 !important; letter-spacing: -0.01em; }',
			'.lp-wrap h3.lp-sec-title { font-size: 15px !important; font-weight: 700 !important; }',
			'.lp-wrap strong { color: var(--lp-text) !important; }',
			'.lp-wrap code { background: var(--lp-pill) !important; color: var(--lp-text) !important; padding: 2px 6px; border-radius: 5px; font-size: 12px; border: none !important; }',
			'.lp-hero { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }',
			'.lp-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }',
			'.lp-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; flex-shrink: 0; }',
			'.lp-dot.on { background: #10b981; box-shadow: 0 0 0 4px rgba(16,185,129,0.22); }',
			'.lp-dot.off { background: #64748b; }',
			'.lp-pills { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }',
			'.lp-pill { font-size: 12px; padding: 3px 10px; border-radius: 999px; background: var(--lp-pill) !important; color: var(--lp-muted) !important; display: inline-flex; align-items: center; gap: 5px; font-weight: 500; }',
			'.lp-pill.green { background: rgba(16,185,129,0.18) !important; color: #34d399 !important; font-weight: 600; }',
			'.lp-light .lp-pill.green { color: #059669 !important; }',
			'.lp-pill.blue { background: rgba(59,130,246,0.18) !important; color: #60a5fa !important; font-weight: 600; }',
			'.lp-light .lp-pill.blue { color: #2563eb !important; }',
			'.lp-pill.amber { background: rgba(245,158,11,0.18) !important; color: #fbbf24 !important; font-weight: 600; }',
			'.lp-light .lp-pill.amber { color: #d97706 !important; }',
			'.lp-pill.red { background: rgba(239,68,68,0.18) !important; color: #f87171 !important; font-weight: 600; }',
			'.lp-light .lp-pill.red { color: #dc2626 !important; }',
			'.lp-wrap button.lp-switch { position: relative; width: 56px; height: 30px; border-radius: 999px; border: none !important; cursor: pointer; background: var(--lp-switch-off) !important; transition: background .2s; padding: 0 !important; flex-shrink: 0; min-height: 0 !important; box-shadow: inset 0 1px 3px rgba(0,0,0,0.25) !important; }',
			'.lp-wrap button.lp-switch.on { background: #10b981 !important; }',
			'.lp-wrap button.lp-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: #ffffff; box-shadow: 0 1px 4px rgba(0,0,0,0.3); transition: transform .2s; }',
			'.lp-wrap button.lp-switch.on::after { transform: translateX(26px); }',
			'.lp-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; background: var(--lp-seg) !important; border: 1px solid var(--lp-border); padding: 4px; border-radius: 11px; margin-top: 14px; }',
			'.lp-wrap .lp-seg button { border: none !important; background: transparent !important; padding: 8px 10px !important; border-radius: 8px !important; cursor: pointer; font-size: 13px !important; font-weight: 600 !important; color: var(--lp-muted) !important; transition: all .15s; box-shadow: none !important; min-height: 0 !important; }',
			'.lp-wrap .lp-seg button:hover { color: var(--lp-text) !important; }',
			'.lp-wrap .lp-seg button.active { background: #2563eb !important; color: #ffffff !important; box-shadow: 0 2px 8px rgba(37,99,235,0.35) !important; }',
			'.lp-tabs { display: flex; gap: 8px; margin-bottom: 14px; overflow-x: auto; padding-bottom: 2px; }',
			'.lp-wrap button.lp-tab { border: 1px solid var(--lp-border) !important; background: var(--lp-card) !important; padding: 8px 16px !important; border-radius: 10px !important; cursor: pointer; font-size: 13px !important; font-weight: 600 !important; color: var(--lp-muted) !important; white-space: nowrap; box-shadow: none !important; min-height: 0 !important; }',
			'.lp-wrap button.lp-tab:hover { color: var(--lp-text) !important; border-color: #3b82f6 !important; }',
			'.lp-wrap button.lp-tab.active { background: #2563eb !important; color: #ffffff !important; border-color: #2563eb !important; }',
			'.lp-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }',
			'.lp-wrap textarea.lp-textarea, .lp-wrap input.lp-input, .lp-wrap select.lp-select { width: 100%; padding: 8px 11px !important; border-radius: 9px !important; border: 1px solid var(--lp-border) !important; background: var(--lp-input) !important; color: var(--lp-text) !important; font-size: 13px !important; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; box-shadow: none !important; min-height: 0 !important; height: auto !important; }',
			'.lp-wrap textarea.lp-textarea { min-height: 82px !important; resize: vertical; }',
			'.lp-wrap input.lp-input::placeholder, .lp-wrap textarea.lp-textarea::placeholder { color: var(--lp-muted) !important; opacity: 0.72; }',
			'.lp-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }',
			'.lp-wrap button.lp-btn { border: 1px solid var(--lp-border) !important; background: var(--lp-btn) !important; color: var(--lp-text) !important; padding: 7px 14px !important; border-radius: 8px !important; cursor: pointer; font-size: 13px !important; font-weight: 600 !important; transition: all .15s; box-shadow: none !important; min-height: 0 !important; height: auto !important; line-height: 1.3 !important; }',
			'.lp-wrap button.lp-btn:hover { background: var(--lp-btn-hover) !important; }',
			'.lp-wrap button.lp-btn.primary { background: #2563eb !important; color: #ffffff !important; border-color: #2563eb !important; }',
			'.lp-wrap button.lp-btn.primary:hover { background: #1d4ed8 !important; }',
			'.lp-wrap button.lp-btn.success { background: #059669 !important; color: #ffffff !important; border-color: #059669 !important; }',
			'.lp-wrap button.lp-btn.danger { background: rgba(239,68,68,0.16) !important; color: #f87171 !important; border-color: rgba(239,68,68,0.35) !important; }',
			'.lp-light button.lp-btn.danger { color: #dc2626 !important; }',
			'.lp-wrap button.lp-btn.sm { padding: 5px 11px !important; font-size: 12px !important; }',
			'.lp-chip { border: 1px solid var(--lp-border) !important; background: var(--lp-card2) !important; color: var(--lp-text) !important; padding: 5px 11px !important; border-radius: 999px !important; cursor: pointer; font-size: 12px !important; font-weight: 500 !important; display: inline-flex; align-items: center; gap: 5px; transition: all .15s; box-shadow: none !important; min-height: 0 !important; height: auto !important; }',
			'.lp-chip:hover { border-color: #3b82f6 !important; background: var(--lp-node-sel) !important; }',
			'.lp-chip-act { font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; }',
			'.lp-chip-act.PROXY { background: rgba(59,130,246,0.2); color: #60a5fa; }',
			'.lp-chip-act.DIRECT { background: rgba(16,185,129,0.2); color: #34d399; }',
			'.lp-chip-act.REJECT { background: rgba(239,68,68,0.2); color: #f87171; }',
			'.lp-light .lp-chip-act.PROXY { color: #2563eb; }',
			'.lp-light .lp-chip-act.DIRECT { color: #059669; }',
			'.lp-light .lp-chip-act.REJECT { color: #dc2626; }',
			'.lp-node { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; border-radius: 11px; border: 1px solid var(--lp-border); background: var(--lp-card2); margin-bottom: 8px; cursor: pointer; transition: all .15s; }',
			'.lp-node:hover { border-color: #3b82f6; }',
			'.lp-node.selected { border-color: #3b82f6; background: var(--lp-node-sel); }',
			'.lp-node-left { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1; }',
			'.lp-radio { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--lp-muted); flex-shrink: 0; display: flex; align-items: center; justify-content: center; }',
			'.lp-node.selected .lp-radio { border-color: #3b82f6; }',
			'.lp-node.selected .lp-radio::after { content: ""; width: 9px; height: 9px; border-radius: 50%; background: #3b82f6; }',
			'.lp-node-name { font-weight: 600; font-size: 14px; color: var(--lp-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
			'.lp-node-meta { font-size: 12px; color: var(--lp-muted); margin-top: 2px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }',
			'.lp-grp { border: 1px solid var(--lp-border); border-radius: 12px; margin-bottom: 10px; overflow: hidden; background: var(--lp-card2); }',
			'.lp-grp-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; cursor: pointer; user-select: none; transition: background .15s; }',
			'.lp-grp-head:hover { background: var(--lp-node-sel); }',
			'.lp-grp-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; flex-wrap: wrap; }',
			'.lp-chevron { font-size: 12px; color: var(--lp-muted); width: 14px; text-align: center; transition: transform .18s; display: inline-block; }',
			'.lp-chevron.closed { transform: rotate(-90deg); }',
			'.lp-grp-title { font-size: 14px; font-weight: 700; color: var(--lp-text); }',
			'.lp-grp-body { padding: 4px 10px 10px 10px; border-top: 1px solid var(--lp-border); }',
			'.lp-grp-body .lp-node:last-child { margin-bottom: 0; }',
			'.lp-badge { font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 6px; background: rgba(59,130,246,0.18); color: #60a5fa; }',
			'.lp-light .lp-badge { color: #2563eb; }',
			'.lp-badge.hy2 { background: rgba(139,92,246,0.2); color: #a78bfa; }',
			'.lp-light .lp-badge.hy2 { color: #7c3aed; }',
			'.lp-badge.trojan { background: rgba(6,182,212,0.2); color: #22d3ee; }',
			'.lp-light .lp-badge.trojan { color: #0891b2; }',
			'.lp-badge.ss { background: rgba(245,158,11,0.2); color: #fbbf24; }',
			'.lp-light .lp-badge.ss { color: #d97706; }',
			'.lp-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }',
			'.lp-field { margin-bottom: 12px; }',
			'.lp-label { display: block; font-size: 13px; font-weight: 600; color: var(--lp-text) !important; margin-bottom: 5px; }',
			'.lp-hint { font-size: 12px; color: var(--lp-muted) !important; margin-top: 3px; }',
			'.lp-chk-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--lp-border); gap: 10px; }',
			'.lp-chk-row:last-child { border-bottom: none; }',
			'.lp-wrap table.lp-table { width: 100%; border-collapse: collapse; font-size: 13px; background: transparent !important; border: none !important; }',
			'.lp-wrap table.lp-table thead, .lp-wrap table.lp-table tr { background: transparent !important; }',
			'.lp-wrap table.lp-table th { text-align: left; padding: 9px 8px !important; background: var(--lp-card2) !important; color: var(--lp-muted) !important; font-weight: 600 !important; font-size: 12px !important; border-bottom: 1px solid var(--lp-border) !important; border-top: none !important; }',
			'.lp-wrap table.lp-table td { text-align: left; padding: 9px 8px !important; background: transparent !important; color: var(--lp-text) !important; border-bottom: 1px solid var(--lp-border) !important; vertical-align: middle; }',
			'.lp-wrap input[type="checkbox"] { width: 16px; height: 16px; accent-color: #2563eb; cursor: pointer; }',
			'.lp-log { background: #0b0f17 !important; color: #cbd5e1 !important; border: 1px solid var(--lp-border); border-radius: 10px; padding: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; white-space: pre-wrap; max-height: 300px; overflow: auto; margin: 0; }',
			'.lp-toast-box { position: fixed; top: 18px; right: 18px; z-index: 99999; display: flex; flex-direction: column; gap: 8px; pointer-events: none; max-width: 340px; }',
			'.lp-toast { pointer-events: auto; cursor: pointer; padding: 10px 15px; border-radius: 10px; font-size: 13px; font-weight: 600; color: #fff; box-shadow: 0 6px 20px rgba(0,0,0,0.3); transition: opacity .22s, transform .22s; backdrop-filter: blur(8px); }',
			'.lp-toast.ok { background: rgba(16, 185, 129, 0.92); }',
			'.lp-toast.err { background: rgba(239, 68, 68, 0.94); }',
			'@media (max-width: 640px) { .lp-wrap .lp-card { padding: 14px; } .lp-node { flex-direction: column; align-items: stretch; } .lp-toast-box { left: 14px; right: 14px; max-width: none; } }'
		].join('\n');
		document.head.appendChild(E('style', { id: 'liteproxy-styles' }, css));
	},

	refresh: function() {
		var self = this;
		return callGetState().then(function(res) {
			self.state = res.state;
			self.runtime = res.runtime;
			self.rerender();
		});
	},

	rerender: function() {
		if (!this.rootEl) return;
		this.rootEl.className = 'lp-wrap ' + (detectDarkTheme() ? 'lp-dark' : 'lp-light');
		var content = this.buildUI();
		this.rootEl.innerHTML = '';
		this.rootEl.appendChild(content);
	},

	render: function(data) {
		this.injectStyles();
		this.state = data.state;
		this.runtime = data.runtime;
		this.rootEl = E('div', { class: 'lp-wrap ' + (detectDarkTheme() ? 'lp-dark' : 'lp-light') });
		this.rootEl.appendChild(this.buildUI());
		return this.rootEl;
	},

	buildUI: function() {
		var self = this;
		var st = this.state;
		var rt = this.runtime;

		var activeNode = null;
		(st.nodes || []).forEach(function(n) {
			if (n.id === st.selected) activeNode = n;
		});

		var hero = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-hero' }, [
				E('div', {}, [
					E('div', { class: 'lp-title-row' }, [
						E('span', { class: 'lp-dot ' + (rt.running ? 'on' : 'off') }),
						E('h2', { class: 'lp-title' }, 'LiteProxy'),
						E('span', { class: 'lp-pill ' + (rt.running ? 'green' : '') }, rt.running ? ('运行中 · ' + rt.rss_mb + ' MB') : '已停止'),
						rt.running ? E('span', { class: 'lp-pill blue' }, '连接: ' + rt.connections) : '',
						rt.nft_active ? E('span', { class: 'lp-pill green' }, 'TProxy 生效') : ''
					]),
					E('div', { class: 'lp-pills' }, [
						E('span', { class: 'lp-pill' }, '内核: mihomo (上限 ' + st.settings.mem_limit_mb + 'MB)'),
						E('span', { class: 'lp-pill' }, '当前节点: ' + (activeNode ? activeNode.name : '未选择')),
						E('span', { class: 'lp-pill' }, '混合端口: ' + st.settings.mixed_port)
					])
				]),
				E('button', {
					class: 'lp-switch ' + (rt.running ? 'on' : ''),
					title: rt.running ? '点击关闭代理' : '点击开启代理',
					click: function() {
						var next = !rt.running;
						callSetEnabled(next).then(function(r) {
							if (!r.ok) { toast(r.error || '操作失败', true); return; }
							toast(next ? 'LiteProxy 已启动' : 'LiteProxy 已停止');
							setTimeout(function() { self.refresh(); }, 1800);
							self.state = r.state; self.runtime = r.runtime; self.rerender();
						});
					}
				})
			]),
			E('div', { class: 'lp-seg' }, [
				['rule', '规则分流 (配置)'],
				['global', '全局代理'],
				['direct', '全局直连']
			].map(function(item) {
				return E('button', {
					class: st.mode === item[0] ? 'active' : '',
					click: function() {
						callSetMode(item[0]).then(function(r) {
							if (!r.ok) { toast(r.error || '切换失败', true); return; }
							self.state = r.state; self.runtime = r.runtime; self.rerender();
							toast('已切换模式: ' + item[1]);
						});
					}
				}, item[1]);
			}))
		]);

		var tabs = E('div', { class: 'lp-tabs' }, [
			['nodes', '节点与订阅 (' + (st.nodes || []).length + ')'],
			['dns', 'DNS 设置'],
			['rules', '规则与规则集'],
			['settings', '设置与诊断']
		].map(function(t) {
			return E('button', {
				class: 'lp-tab ' + (self.activeTab === t[0] ? 'active' : ''),
				click: function() {
					self.activeTab = t[0];
					if (t[0] === 'settings' && !self.logText) {
						callGetLogs().then(function(r) {
							self.logText = r.logs || '';
							self.rerender();
						});
					} else {
						self.rerender();
					}
				}
			}, t[1]);
		}));

		var body = null;
		if (this.activeTab === 'nodes') body = this.buildNodesTab();
		else if (this.activeTab === 'dns') body = this.buildDnsTab();
		else if (this.activeTab === 'rules') body = this.buildRulesTab();
		else body = this.buildSettingsTab();

		return E('div', {}, [hero, tabs, body]);
	},

	buildNodesTab: function() {
		var self = this;
		var st = this.state;
		var collapsed = this.loadCollapsed();

		// Collect existing group names in order
		var groupOrder = [];
		var groupMap = {};
		(st.nodes || []).forEach(function(n) {
			var g = (n.group && n.group.trim()) ? n.group.trim() : '默认分组';
			if (!groupMap[g]) {
				groupMap[g] = [];
				groupOrder.push(g);
			}
			groupMap[g].push(n);
		});

		var pasteBox = E('textarea', {
			class: 'lp-textarea',
			placeholder: '直接粘贴节点链接（支持多行或 Base64）：\nvless://... (含 xhttp / Vision + Reality)\nvmess://...  trojan://...  ss://...  hy2://...  tuic://...  anytls://...  socks5://...'
		});
		var grpDatalist = E('datalist', { id: 'lp-group-list' }, groupOrder.map(function(g) {
			return E('option', { value: g });
		}));
		var importGrpInput = E('input', {
			class: 'lp-input',
			list: 'lp-group-list',
			style: 'width: 170px;',
			placeholder: '导入分组（默认分组）'
		});

		var subNameInput = E('input', { class: 'lp-input', style: 'flex: 1; min-width: 120px;', placeholder: '订阅名称（如：机场A）' });
		var subUrlInput = E('input', { class: 'lp-input', style: 'flex: 3; min-width: 220px;', placeholder: '粘贴订阅链接 https://...' });

		var importCard = E('div', { class: 'lp-card' }, [
			grpDatalist,
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '快速导入节点（v2rayN 方式）'),
				E('div', { class: 'lp-row' }, [
					importGrpInput,
					E('button', {
						class: 'lp-btn primary',
						click: function() {
							var txt = pasteBox.value.trim();
							if (!txt) { toast('请先粘贴节点链接', true); return; }
							callImportNodes(txt, importGrpInput.value.trim() || '默认分组').then(function(r) {
								if (!r.ok) { toast(r.error || '导入失败', true); return; }
								toast('成功导入 ' + r.added + ' 个节点');
								self.state = r.state; self.runtime = r.runtime; self.rerender();
							});
						}
					}, '+ 解析并导入')
				])
			]),
			pasteBox,
			E('div', { style: 'margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--lp-border);' }, [
				E('div', { class: 'lp-label' }, '订阅链接管理（支持 Base64 / 节点文本订阅，自动按订阅名分组）'),
				E('div', { class: 'lp-row' }, [
					subNameInput,
					subUrlInput,
					E('button', {
						class: 'lp-btn',
						click: function() {
							var u = subUrlInput.value.trim();
							if (!u) { toast('请填写订阅链接', true); return; }
							toast('正在拉取订阅...');
							callAddSub(subNameInput.value.trim() || '我的订阅', u).then(function(r) {
								if (!r.ok) { toast(r.error || '拉取失败', true); return; }
								toast('订阅添加成功，共导入 ' + r.added + ' 个节点');
								self.state = r.state; self.runtime = r.runtime; self.rerender();
							});
						}
					}, '拉取订阅')
				]),
				(st.subscriptions || []).length ? E('div', { style: 'margin-top: 10px;' }, st.subscriptions.map(function(sub) {
					return E('div', { class: 'lp-chk-row' }, [
						E('div', {}, [
							E('strong', {}, sub.name + ' '),
							E('span', { class: 'lp-pill' }, sub.count + ' 个节点'),
							E('div', { class: 'lp-hint' }, '上次更新: ' + fmtTime(sub.updated))
						]),
						E('div', { class: 'lp-row' }, [
							E('button', {
								class: 'lp-btn sm',
								click: function() {
									toast('正在更新订阅: ' + sub.name);
									callUpdateSub(sub.id).then(function(r) {
										if (!r.ok) { toast(r.error || '更新失败', true); return; }
										toast('订阅已更新，共 ' + r.count + ' 个节点');
										self.state = r.state; self.runtime = r.runtime; self.rerender();
									});
								}
							}, '更新'),
							E('button', {
								class: 'lp-btn sm danger',
								click: function() {
									callDeleteSub(sub.id).then(function(r) {
										self.state = r.state; self.runtime = r.runtime; self.rerender();
										toast('已删除订阅');
									});
								}
							}, '删除')
						])
					]);
				})) : ''
			])
		]);

		function renderNodeRow(n, curGroup) {
			var isSel = (n.id === st.selected);
			var bClass = 'lp-badge';
			if (n.type === 'hysteria2' || n.type === 'tuic') bClass += ' hy2';
			else if (n.type === 'trojan') bClass += ' trojan';
			else if (n.type === 'ss') bClass += ' ss';

			var delayPill = '';
			if (n.delay != null) {
				if (n.delay > 0) {
					var dc = n.delay < 180 ? 'green' : (n.delay < 400 ? 'amber' : 'red');
					delayPill = E('span', { class: 'lp-pill ' + dc }, n.delay + ' ms');
				} else {
					delayPill = E('span', { class: 'lp-pill red' }, '超时');
				}
			}

			return E('div', {
				class: 'lp-node ' + (isSel ? 'selected' : ''),
				click: function() {
					if (isSel) return;
					callSelectNode(n.id).then(function(r) {
						if (!r.ok) { toast(r.error || '切换失败', true); return; }
						self.state = r.state; self.runtime = r.runtime; self.rerender();
						toast('已切换到节点: ' + n.name);
					});
				}
			}, [
				E('div', { class: 'lp-node-left' }, [
					E('div', { class: 'lp-radio' }),
					E('div', { style: 'min-width: 0; flex: 1;' }, [
						E('div', { class: 'lp-node-name' }, n.name),
						E('div', { class: 'lp-node-meta' }, [
							E('span', { class: bClass }, n.badge || (n.type || '').toUpperCase()),
							E('span', {}, n.server + ':' + n.port)
						])
					])
				]),
				E('div', { class: 'lp-row' }, [
					delayPill,
					E('button', {
						class: 'lp-btn sm',
						title: '移动到其他分组或新建分组',
						click: function(ev) {
							ev.stopPropagation();
							var nextG = window.prompt('输入目标分组名称（输入新名称即新建分组）：', curGroup);
							if (nextG == null || !nextG.trim() || nextG.trim() === curGroup) return;
							callSetNodeGroup(n.id, nextG.trim()).then(function(r) {
								if (!r.ok) { toast(r.error || '分组失败', true); return; }
								delete collapsed[nextG.trim()];
								self.saveCollapsed();
								self.state = r.state; self.runtime = r.runtime; self.rerender();
								toast('已移动到分组「' + nextG.trim() + '」');
							});
						}
					}, '分组'),
					E('button', {
						class: 'lp-btn sm danger',
						click: function(ev) {
							ev.stopPropagation();
							callDeleteNode(n.id).then(function(r) {
								self.state = r.state; self.runtime = r.runtime; self.rerender();
							});
						}
					}, '删除')
				])
			]);
		}

		var allCollapsed = groupOrder.length > 0 && groupOrder.every(function(g) { return !!collapsed[g]; });

		var groupBlocks = groupOrder.length ? groupOrder.map(function(gName) {
			var list = groupMap[gName];
			var isClosed = !!collapsed[gName];
			var activeInGrp = null;
			list.forEach(function(n) { if (n.id === st.selected) activeInGrp = n; });

			return E('div', { class: 'lp-grp' }, [
				E('div', {
					class: 'lp-grp-head',
					click: function() {
						collapsed[gName] = !collapsed[gName];
						self.saveCollapsed();
						self.rerender();
					}
				}, [
					E('div', { class: 'lp-grp-left' }, [
						E('span', { class: 'lp-chevron ' + (isClosed ? 'closed' : '') }, '▼'),
						E('span', { class: 'lp-grp-title' }, gName),
						E('span', { class: 'lp-pill' }, list.length + ' 个'),
						activeInGrp ? E('span', { class: 'lp-pill blue' }, '当前: ' + activeInGrp.name) : ''
					]),
					E('div', { class: 'lp-row' }, [
						E('button', {
							class: 'lp-btn sm',
							click: function(ev) {
								ev.stopPropagation();
								var newName = window.prompt('重命名分组（若输入已有分组名将自动合并）：', gName);
								if (newName == null || !newName.trim() || newName.trim() === gName) return;
								callRenameGroup(gName, newName.trim()).then(function(r) {
									if (!r.ok) { toast(r.error || '重命名失败', true); return; }
									if (collapsed[gName]) {
										collapsed[newName.trim()] = true;
										delete collapsed[gName];
										self.saveCollapsed();
									}
									self.state = r.state; self.runtime = r.runtime; self.rerender();
									toast('分组已更新为「' + newName.trim() + '」');
								});
							}
						}, '重命名')
					])
				]),
				isClosed ? '' : E('div', { class: 'lp-grp-body' }, list.map(function(n) {
					return renderNodeRow(n, gName);
				}))
			]);
		}) : [E('div', { class: 'lp-hint', style: 'padding: 18px 0; text-align: center;' }, '还没有节点，请在上方直接粘贴 vless:// / vmess:// / trojan:// / hy2:// 等链接导入。')];

		var listCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '节点列表（点击即切换）'),
				E('div', { class: 'lp-row' }, [
					groupOrder.length ? E('button', {
						class: 'lp-btn sm',
						click: function() {
							var nextState = !allCollapsed;
							groupOrder.forEach(function(g) { collapsed[g] = nextState; });
							self.saveCollapsed();
							self.rerender();
						}
					}, allCollapsed ? '全部展开' : '全部折叠') : '',
					E('button', {
						class: 'lp-btn sm primary',
						click: function() {
							toast('正在测速，请稍候...');
							callTestDelays().then(function(r) {
								if (r.ok) {
									self.state = r.state; self.rerender();
									toast('全部节点测速完成');
								}
							});
						}
					}, '一键测速'),
					E('button', {
						class: 'lp-btn sm',
						click: function() { self.refresh(); }
					}, '刷新状态'),
					(st.nodes || []).length ? E('button', {
						class: 'lp-btn sm danger',
						click: function() {
							if (!confirm('确定清空全部节点？')) return;
							callDeleteNode('__ALL__').then(function(r) {
								self.state = r.state; self.runtime = r.runtime; self.rerender();
								toast('已清空节点');
							});
						}
					}, '清空') : ''
				])
			]),
			E('div', {}, groupBlocks)
		]);

		return E('div', {}, [importCard, listCard]);
	},

	buildDnsTab: function() {
		var self = this;
		var d = this.state.dns;

		var hijackChk = E('input', { type: 'checkbox', checked: d.hijack ? 'checked' : null });
		var ipv6Chk = E('input', { type: 'checkbox', checked: d.ipv6 ? 'checked' : null });
		var modeSel = E('select', { class: 'lp-select', style: 'width: auto;' }, [
			E('option', { value: 'fake-ip', selected: d.enhanced_mode !== 'redir-host' ? 'selected' : null }, 'Fake-IP（推荐 · 零污染、响应最快）'),
			E('option', { value: 'redir-host', selected: d.enhanced_mode === 'redir-host' ? 'selected' : null }, 'Redir-Host（真实 IP 解析）')
		]);
		var directTa = E('textarea', { class: 'lp-textarea' }, (d.direct_dns || []).join('\n'));
		var proxyTa = E('textarea', { class: 'lp-textarea' }, (d.proxy_dns || []).join('\n'));
		var filterTa = E('textarea', { class: 'lp-textarea' }, (d.fake_ip_filter || []).join('\n'));

		return E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, 'DNS 自由配置'),
				E('button', {
					class: 'lp-btn primary',
					click: function() {
						var payload = {
							hijack: hijackChk.checked,
							ipv6: ipv6Chk.checked,
							enhanced_mode: modeSel.value,
							direct_dns: linesToArray(directTa.value),
							proxy_dns: linesToArray(proxyTa.value),
							fake_ip_filter: linesToArray(filterTa.value)
						};
						callSaveDns(payload).then(function(r) {
							if (!r.ok) { toast(r.error || '保存失败', true); return; }
							self.state = r.state; self.runtime = r.runtime; self.rerender();
							toast('DNS 配置已保存并生效');
						});
					}
				}, '保存并应用')
			]),
			E('div', { class: 'lp-chk-row' }, [
				E('div', {}, [
					E('strong', {}, '劫持局域网 DNS 请求（53 端口）'),
					E('div', { class: 'lp-hint' }, '关闭代理时自动还原，不修改系统 dnsmasq 配置')
				]),
				hijackChk
			]),
			E('div', { class: 'lp-chk-row' }, [
				E('div', {}, [
					E('strong', {}, 'DNS 解析模式'),
					E('div', { class: 'lp-hint' }, 'Fake-IP 对齐小火箭默认体验；如遇到极少数软件不兼容可切 Redir-Host')
				]),
				modeSel
			]),
			E('div', { class: 'lp-chk-row' }, [
				E('div', {}, [
					E('strong', {}, '允许 IPv6（AAAA）解析'),
					E('div', { class: 'lp-hint' }, '关闭可避免部分国外网站走 IPv6 绕过代理导致打不开（推荐关闭）')
				]),
				ipv6Chk
			]),
			E('div', { class: 'lp-grid2', style: 'margin-top: 14px;' }, [
				E('div', { class: 'lp-field' }, [
					E('label', { class: 'lp-label' }, '国内直连 DNS（每行一个）'),
					directTa,
					E('div', { class: 'lp-hint' }, '支持普通 IP（223.5.5.5）、DoH（https://dns.alidns.com/dns-query）、DoT（tls://dns.alidns.com）')
				]),
				E('div', { class: 'lp-field' }, [
					E('label', { class: 'lp-label' }, '国外代理 DNS（每行一个）'),
					proxyTa,
					E('div', { class: 'lp-hint' }, '建议填 DoH/DoT（如 https://1.1.1.1/dns-query、https://8.8.8.8/dns-query）')
				])
			]),
			E('div', { class: 'lp-field' }, [
				E('label', { class: 'lp-label' }, 'Fake-IP 跳过域名（不返回 198.18.x.x，每行一个）'),
				filterTa
			])
		]);
	},

	buildRulesTab: function() {
		var self = this;
		var st = this.state;
		var rt = this.runtime;
		var rulesets = JSON.parse(JSON.stringify(st.rulesets || []));
		var customRules = JSON.parse(JSON.stringify(st.custom_rules || []));
		var finalAction = st.settings.final_action || 'PROXY';

		function persistRules(msg) {
			callSaveRules(rulesets, customRules, finalAction).then(function(r) {
				if (!r.ok) { toast(r.error || '保存失败', true); return; }
				self.state = r.state; self.runtime = r.runtime; self.rerender();
				if (msg) toast(msg);
			});
		}

		function makeActionSelect(currentVal, onChange, compact) {
			var nodes = st.nodes || [];
			var baseOpts = [
				E('option', { value: 'PROXY', selected: currentVal === 'PROXY' ? 'selected' : null }, 'PROXY (默认主节点)'),
				E('option', { value: 'DIRECT', selected: currentVal === 'DIRECT' ? 'selected' : null }, 'DIRECT (直连)'),
				E('option', { value: 'REJECT', selected: currentVal === 'REJECT' ? 'selected' : null }, 'REJECT (拦截)')
			];
			var nodeGroup = E('optgroup', { label: '指定特定节点' },
				nodes.length ? nodes.map(function(n) {
					var v = 'NODE:' + n.id;
					var lbl = n.name + ' [' + (n.badge || (n.type || '').toUpperCase()) + ']';
					return E('option', { value: v, selected: currentVal === v ? 'selected' : null }, lbl);
				}) : [E('option', { value: '', disabled: 'disabled' }, '（导入节点后可在此指定）')]
			);
			return E('select', {
				class: 'lp-select',
				style: compact ? 'width: auto; max-width: 190px; padding: 4px 8px;' : 'width: auto; max-width: 210px;',
				change: onChange || null
			}, baseOpts.concat([nodeGroup]));
		}

		// 1. Final fallback + One-click presets
		var finalSel = makeActionSelect(finalAction, function() {
			finalAction = this.value;
			persistRules('已更新兜底分流策略');
		}, false);
		var finalCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head', style: 'margin-bottom: 8px;' }, [
				E('h3', { class: 'lp-sec-title' }, '默认兜底分流（FINAL / MATCH）'),
				E('div', { class: 'lp-row' }, [
					E('button', {
						class: 'lp-btn sm ' + (finalAction === 'PROXY' ? 'primary' : ''),
						click: function() { finalAction = 'PROXY'; persistRules('兜底已设为：走默认主节点 (PROXY)'); }
					}, '走代理 (白名单)'),
					E('button', {
						class: 'lp-btn sm ' + (finalAction === 'DIRECT' ? 'primary' : ''),
						click: function() { finalAction = 'DIRECT'; persistRules('兜底已设为：直连 (黑名单)'); }
					}, '直连 (黑名单)'),
					finalSel
				])
			]),
			E('div', { class: 'lp-hint', style: 'margin-bottom: 10px;' }, '所有前面规则都未命中时执行此兜底策略：可直接选走代理 (PROXY)、直连 (DIRECT)，或在右侧下拉框指定特定节点。'),
			E('div', { class: 'lp-row' }, [
				E('span', { class: 'lp-hint', style: 'margin:0;' }, '一键套用模板：'),
				E('button', {
					class: 'lp-btn sm',
					click: function() {
						callApplyPreset('whitelist_lite').then(function(r) {
							if (r.ok) { self.state = r.state; self.runtime = r.runtime; self.rerender(); toast('已套用「轻量白名单」模板'); }
						});
					}
				}, '轻量白名单'),
				E('button', {
					class: 'lp-btn sm',
					click: function() {
						callApplyPreset('media_adblock').then(function(r) {
							if (r.ok) { self.state = r.state; self.runtime = r.runtime; self.rerender(); toast('已套用「流媒体 + AI + 广告拦截」模板，可点「更新缓存」拉取新规则'); }
						});
					}
				}, '流媒体 + AI + 广告拦截'),
				E('button', {
					class: 'lp-btn sm',
					click: function() {
						callApplyPreset('blacklist_min').then(function(r) {
							if (r.ok) { self.state = r.state; self.runtime = r.runtime; self.rerender(); toast('已套用「极简黑名单」模板（仅 ~20KB 规则）'); }
						});
					}
				}, '极简黑名单 (超省内存)')
			])
		]);

		// 2. GitHub Rule Importer & Curated Catalog
		var ghUrl = E('input', {
			class: 'lp-input',
			style: 'flex: 3; min-width: 240px;',
			placeholder: '粘贴任意 GitHub 规则链接（支持 github.com/blob、raw、.mrs / .list / .yaml / 小火箭 .conf）'
		});
		var ghName = E('input', { class: 'lp-input', style: 'flex: 1; min-width: 110px;', placeholder: '名称（留空自动识别）' });
		var ghAct = makeActionSelect('PROXY', null, false);
		var ghMode = E('select', { class: 'lp-select', style: 'width: auto;' }, [
			E('option', { value: 'ruleset' }, '作为规则集（推荐·可自动更新）'),
			E('option', { value: 'custom' }, '解析为自定义规则 / 小火箭 .conf')
		]);

		var ghGroups = GITHUB_CATALOG.map(function(grp) {
			return E('div', { style: 'margin-top: 10px;' }, [
				E('div', { class: 'lp-hint', style: 'margin-bottom: 6px; font-weight: 600;' }, grp.group + '（点一下自动加速下载并加入）：'),
				E('div', { class: 'lp-row' }, grp.items.map(function(it) {
					return E('button', {
						class: 'lp-chip',
						click: function() {
							toast('正在从 GitHub 加速镜像拉取「' + it.name + '」...');
							callImportGithubRule(it.url, it.name, it.action, 'ruleset').then(function(r) {
								if (!r.ok) { toast(r.error || '拉取失败', true); return; }
								toast('已导入规则集「' + it.name + '」(' + r.entry.format + '/' + r.entry.behavior + ')');
								self.state = r.state; self.runtime = r.runtime; self.rerender();
							});
						}
					}, [
						E('span', {}, '+ ' + it.name),
						E('span', { class: 'lp-chip-act ' + it.action }, it.action)
					]);
				}))
			]);
		});

		var githubCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, 'GitHub 规则直链导入 & 精选规则库'),
				E('button', {
					class: 'lp-btn sm primary',
					click: function() {
						var u = ghUrl.value.trim();
						if (!u) { toast('请粘贴 GitHub 规则链接', true); return; }
						toast('正在通过加速镜像拉取并识别格式...');
						callImportGithubRule(u, ghName.value.trim(), ghAct.value, ghMode.value).then(function(r) {
							if (!r.ok) { toast(r.error || '导入失败', true); return; }
							if (r.mode === 'custom') {
								toast('已从链接解析导入 ' + r.added + ' 条自定义规则');
							} else {
								toast('已成功添加远程规则集「' + r.entry.name + '」(' + r.entry.format + '/' + r.entry.behavior + ')');
							}
							self.state = r.state; self.runtime = r.runtime; self.rerender();
						});
					}
				}, '拉取并导入')
			]),
			E('div', { class: 'lp-row' }, [ghUrl, ghName, ghAct, ghMode]),
			E('div', { class: 'lp-hint', style: 'margin-top: 6px;' }, '自动把 github.com/.../blob/... 转换为国内高速 jsDelivr / ghfast 加速链接，无需先开代理也能直接下载。')
		].concat(ghGroups));

		// 3. Rulesets table
		var rsRows = rulesets.map(function(rs, idx) {
			var sz = (rt.rule_sizes && rt.rule_sizes[rs.id]) ? rt.rule_sizes[rs.id] : 0;
			var actSel = makeActionSelect(rs.action || 'PROXY', function() {
				rulesets[idx].action = this.value;
			}, true);

			return E('tr', {}, [
				E('td', {}, E('input', {
					type: 'checkbox',
					checked: rs.enabled ? 'checked' : null,
					change: function() { rulesets[idx].enabled = this.checked; }
				})),
				E('td', {}, [
					E('strong', {}, rs.name),
					E('div', { class: 'lp-hint' }, rs.behavior + ' · ' + (rs.format || 'mrs') + ' · ' + fmtSize(sz))
				]),
				E('td', {}, actSel),
				E('td', {}, E('button', {
					class: 'lp-btn sm danger',
					click: function() {
						rulesets.splice(idx, 1);
						persistRules('已删除规则集');
					}
				}, '删'))
			]);
		});

		var rulesetsCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '已配置规则集（按顺序匹配）'),
				E('div', { class: 'lp-row' }, [
					E('button', {
						class: 'lp-btn sm',
						click: function() {
							toast('正在下载/更新已勾选的规则集...');
							callUpdateRulesets().then(function(r) {
								if (r.ok) {
									toast('规则集更新完成：成功 ' + r.updated + '，失败 ' + r.failed);
									self.refresh();
								}
							});
						}
					}, '更新缓存'),
					E('button', {
						class: 'lp-btn sm primary',
						click: function() { persistRules('规则集已保存'); }
					}, '保存规则集')
				])
			]),
			E('table', { class: 'lp-table' }, [
				E('thead', {}, E('tr', {}, [
					E('th', { style: 'width:46px;' }, '启用'),
					E('th', {}, '规则集'),
					E('th', { style: 'width:195px;' }, '策略 / 指定节点'),
					E('th', { style: 'width:54px;' }, '')
				])),
				E('tbody', {}, rsRows)
			])
		]);

		// 4. Custom rules card (Shadowrocket style)
		var crType = E('select', { class: 'lp-select', style: 'width:auto;' }, [
			'DOMAIN-SUFFIX', 'DOMAIN', 'DOMAIN-KEYWORD', 'IP-CIDR', 'DST-PORT'
		].map(function(t) { return E('option', { value: t }, t); }));
		var crVal = E('input', { class: 'lp-input', style: 'flex:2; min-width:160px;', placeholder: '如：openai.com 或 1.2.3.4/24' });
		var crAct = makeActionSelect('PROXY', null, false);
		var crNote = E('input', { class: 'lp-input', style: 'flex:1; min-width:100px;', placeholder: '备注（可选）' });
		var bulkRuleBox = E('textarea', {
			class: 'lp-textarea',
			style: 'min-height: 64px;',
			placeholder: '粘贴小火箭 [Rule] 规则批量导入，例如：\nDOMAIN-SUFFIX,claude.ai,PROXY\nDOMAIN,my-nas.example.com,DIRECT\nDOMAIN-KEYWORD,adservice,REJECT'
		});

		var crRows = customRules.length ? customRules.map(function(r, idx) {
			var rowActSel = makeActionSelect(r.action || 'PROXY', function() {
				customRules[idx].action = this.value;
			}, true);
			return E('tr', {}, [
				E('td', {}, E('input', {
					type: 'checkbox',
					checked: r.enabled ? 'checked' : null,
					change: function() { customRules[idx].enabled = this.checked; }
				})),
				E('td', {}, E('span', { class: 'lp-badge' }, r.type)),
				E('td', {}, [E('code', {}, r.value), r.comment ? E('span', { class: 'lp-hint' }, ' #' + r.comment) : '']),
				E('td', {}, rowActSel),
				E('td', {}, E('div', { class: 'lp-row' }, [
					idx > 0 ? E('button', { class: 'lp-btn sm', click: function() {
						var tmp = customRules[idx - 1]; customRules[idx - 1] = customRules[idx]; customRules[idx] = tmp;
						persistRules();
					} }, '↑') : '',
					idx < customRules.length - 1 ? E('button', { class: 'lp-btn sm', click: function() {
						var tmp = customRules[idx + 1]; customRules[idx + 1] = customRules[idx]; customRules[idx] = tmp;
						persistRules();
					} }, '↓') : '',
					E('button', { class: 'lp-btn sm danger', click: function() {
						customRules.splice(idx, 1);
						persistRules('已删除规则');
					} }, '删')
				]))
			]);
		}) : [E('tr', {}, E('td', { colspan: 5, style: 'text-align:center; opacity:.65; padding:14px;' }, '暂无自定义规则（优先级高于规则集，可随时单条添加或粘贴小火箭规则）'))];

		var customCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '自定义分流规则（最高优先级 · 小火箭格式）'),
				E('button', { class: 'lp-btn sm primary', click: function() { persistRules('自定义规则已保存'); } }, '保存规则')
			]),
			E('div', { class: 'lp-row', style: 'margin-bottom: 12px;' }, [
				crType, crVal, crAct, crNote,
				E('button', {
					class: 'lp-btn sm primary',
					click: function() {
						var v = crVal.value.trim();
						if (!v) { toast('请输入匹配值', true); return; }
						customRules.unshift({ enabled: true, type: crType.value, value: v, action: crAct.value, comment: crNote.value.trim() });
						persistRules('已添加自定义规则');
					}
				}, '+ 添加')
			]),
			E('table', { class: 'lp-table' }, [
				E('thead', {}, E('tr', {}, [
					E('th', { style: 'width:40px;' }, '启'),
					E('th', { style: 'width:130px;' }, '类型'),
					E('th', {}, '规则内容'),
					E('th', { style: 'width:195px;' }, '策略 / 指定节点'),
					E('th', { style: 'width:120px;' }, '操作')
				])),
				E('tbody', {}, crRows)
			]),
			E('div', { style: 'margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--lp-border);' }, [
				E('div', { class: 'lp-sec-head', style: 'margin-bottom: 6px;' }, [
					E('span', { class: 'lp-label', style: 'margin:0;' }, '批量粘贴小火箭 [Rule] 规则文本'),
					E('button', {
						class: 'lp-btn sm',
						click: function() {
							var t = bulkRuleBox.value.trim();
							if (!t) { toast('请先粘贴规则文本', true); return; }
							callImportRules(t).then(function(r) {
								if (!r.ok) { toast(r.error || '导入失败', true); return; }
								toast('成功导入 ' + r.added + ' 条规则');
								self.state = r.state; self.runtime = r.runtime; self.rerender();
							});
						}
					}, '批量导入')
				]),
				bulkRuleBox
			])
		]);

		return E('div', {}, [finalCard, githubCard, rulesetsCard, customCard]);
	},

	buildSettingsTab: function() {
		var self = this;
		var s = this.state.settings;

		var tpChk = E('input', { type: 'checkbox', checked: s.tproxy_enabled ? 'checked' : null });
		var quicChk = E('input', { type: 'checkbox', checked: s.block_quic ? 'checked' : null });
		var memIn = E('input', { class: 'lp-input', type: 'number', min: 16, max: 256, value: s.mem_limit_mb || 36 });
		var mixIn = E('input', { class: 'lp-input', type: 'number', min: 1024, max: 65000, value: s.mixed_port || 7890 });
		var tpIn = E('input', { class: 'lp-input', type: 'number', min: 1024, max: 65000, value: s.tproxy_port || 7895 });
		var bypassTa = E('textarea', { class: 'lp-textarea', style: 'min-height: 60px;', placeholder: '每行一个不走代理的局域网 IP，例如：\n10.0.0.150' }, (s.bypass_lan_ips || []).join('\n'));

		var setCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '性能与透明代理设置'),
				E('button', {
					class: 'lp-btn primary',
					click: function() {
						callSaveSettings({
							tproxy_enabled: tpChk.checked,
							block_quic: quicChk.checked,
							mem_limit_mb: parseInt(memIn.value, 10) || 36,
							mixed_port: parseInt(mixIn.value, 10) || 7890,
							tproxy_port: parseInt(tpIn.value, 10) || 7895,
							final_action: s.final_action || 'PROXY',
							bypass_lan_ips: linesToArray(bypassTa.value)
						}).then(function(r) {
							if (!r.ok) { toast(r.error || '保存失败', true); return; }
							self.state = r.state; self.runtime = r.runtime; self.rerender();
							toast('设置已保存');
						});
					}
				}, '保存设置')
			]),
			E('div', { class: 'lp-chk-row' }, [
				E('div', {}, [
					E('strong', {}, '开启全屋透明代理（nftables TProxy）'),
					E('div', { class: 'lp-hint' }, '关闭后仅作为局域网 HTTP/SOCKS5 代理端口（' + (s.mixed_port || 7890) + '）使用')
				]),
				tpChk
			]),
			E('div', { class: 'lp-chk-row' }, [
				E('div', {}, [
					E('strong', {}, '屏蔽 QUIC（UDP 443）'),
					E('div', { class: 'lp-hint' }, '强制浏览器和 YouTube 回退 TCP，显著降低路由器 CPU 占用且减少断流（推荐开启）')
				]),
				quicChk
			]),
			E('div', { class: 'lp-grid2', style: 'margin-top: 12px;' }, [
				E('div', { class: 'lp-field' }, [
					E('label', { class: 'lp-label' }, 'Go 内存软上限 GOMEMLIMIT (MB)'),
					memIn,
					E('div', { class: 'lp-hint' }, '推荐 32–48 MB；越低越省内存，高并发下载可调至 48–64')
				]),
				E('div', { class: 'lp-field' }, [
					E('label', { class: 'lp-label' }, '局域网混合代理端口 (HTTP/SOCKS5)'),
					mixIn
				]),
				E('div', { class: 'lp-field' }, [
					E('label', { class: 'lp-label' }, 'TProxy 透明代理端口'),
					tpIn
				])
			]),
			E('div', { class: 'lp-field' }, [
				E('label', { class: 'lp-label' }, '绕过透明代理的局域网设备 IP（白名单）'),
				bypassTa
			])
		]);

		var connBox = this.connResults ? E('div', { class: 'lp-pills', style: 'margin-bottom: 12px;' }, this.connResults.map(function(c) {
			return E('span', { class: 'lp-pill ' + (c.ok ? 'green' : 'red') }, c.name + ': ' + (c.ok ? (c.ms + ' ms') : '失败'));
		})) : '';

		var diagCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '连通性检测与运行日志'),
				E('div', { class: 'lp-row' }, [
					E('button', {
						class: 'lp-btn sm success',
						click: function() {
							toast('正在检测连通性...');
							callCheckConn().then(function(r) {
								if (r.ok) { self.connResults = r.results; self.rerender(); }
							});
						}
					}, '检测连通性'),
					E('button', {
						class: 'lp-btn sm',
						click: function() {
							callGetLogs().then(function(r) {
								self.logText = r.logs || '暂无日志';
								self.runtime = r.runtime;
								self.rerender();
							});
						}
					}, '刷新日志')
				])
			]),
			connBox,
			E('pre', { class: 'lp-log' }, this.logText || '点击「刷新日志」查看 LiteProxy 运行日志')
		]);

		var rt = this.runtime || {};
		var chSel = E('select', {
			class: 'lp-select',
			style: 'width: auto;',
			change: function() { self.coreChannel = this.value; }
		}, [
			E('option', { value: 'stable', selected: self.coreChannel !== 'alpha' ? 'selected' : null }, '正式版 (Stable · 推荐)'),
			E('option', { value: 'alpha', selected: self.coreChannel === 'alpha' ? 'selected' : null }, '预览版 (Alpha · 最新特性)')
		]);

		var relBox = self.coreCheckInfo ? E('div', { class: 'lp-pills', style: 'margin-top: 8px;' }, [
			E('span', { class: 'lp-pill blue' }, '远程最新: ' + (self.coreCheckInfo.tag || '-')),
			E('span', { class: 'lp-pill' }, self.coreCheckInfo.asset_name || ''),
			self.coreCheckInfo.asset_size ? E('span', { class: 'lp-pill' }, '压缩包 ' + fmtSize(self.coreCheckInfo.asset_size)) : ''
		]) : '';

		var updateCard = E('div', { class: 'lp-card' }, [
			E('div', { class: 'lp-sec-head' }, [
				E('h3', { class: 'lp-sec-title' }, '内核与插件一键更新'),
				E('div', { class: 'lp-row' }, [
					chSel,
					E('button', {
						class: 'lp-btn sm',
						click: function() {
							toast('正在查询 MetaCubeX/mihomo 最新版本...');
							callCheckCoreUpdate(self.coreChannel).then(function(r) {
								if (!r.ok) { toast(r.error || '查询失败', true); return; }
								self.coreCheckInfo = r.release;
								self.runtime = r.runtime;
								self.rerender();
								toast('已获取最新版本: ' + r.release.tag);
							});
						}
					}, '检查新版本'),
					E('button', {
						class: 'lp-btn sm primary',
						click: function() {
							if (!confirm('将从 MetaCubeX/mihomo 下载最新 ' + (self.coreChannel === 'alpha' ? 'Alpha 预览版' : '正式版') + ' 内核，校验当前配置通过后自动替换，是否继续？')) return;
							toast('正在下载并校验新内核，请稍候（约 10–30 秒）...');
							callUpdateCore(self.coreChannel).then(function(r) {
								if (!r.ok) { toast(r.error || '内核更新失败', true); return; }
								self.runtime = r.runtime;
								self.coreCheckInfo = null;
								self.rerender();
								toast('内核更新成功: ' + r.version);
							});
						}
					}, '一键更新内核'),
					E('button', {
						class: 'lp-btn sm',
						click: function() {
							if (!confirm('将从 GitHub (LowBiu/openwrt-liteproxy) 拉取最新 LiteProxy 插件代码并自动刷新页面，节点与规则配置会完整保留，是否继续？')) return;
							toast('正在更新 LiteProxy 插件，约 5 秒后自动刷新...');
							callUpdatePlugin().then(function(r) {
								if (!r.ok) { toast(r.error || '更新失败', true); return; }
								setTimeout(function() { window.location.reload(); }, 5000);
							});
						}
					}, '更新 LiteProxy 插件')
				])
			]),
			E('div', { class: 'lp-pills' }, [
				E('span', { class: 'lp-pill' }, '当前内核: ' + (rt.core_version || '未知')),
				E('span', { class: 'lp-pill' }, '架构: ' + (rt.core_arch || 'linux-arm64')),
				E('span', { class: 'lp-pill ' + ((rt.overlay_free_mb || 0) >= 35 ? 'green' : 'amber') }, '闪存剩余: ' + (rt.overlay_free_mb || 0) + ' MB')
			]),
			relBox,
			E('div', { class: 'lp-hint', style: 'margin-top: 8px;' }, '安全机制：下载后会先检查剩余空间、验证二进制可执行并用新内核校验你当前全部节点与规则配置，全部通过才替换，失败自动保留原内核。')
		]);

		return E('div', {}, [setCard, updateCard, diagCard]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
