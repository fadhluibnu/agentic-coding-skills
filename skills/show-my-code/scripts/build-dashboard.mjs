#!/usr/bin/env node
/**
 * Show My Code — Minimalist Dashboard Hub generator.
 * Scans `<outDir>` (`modules/`, `plans/`, optional Level 1 `index.html`) and produces
 * one clean, self-contained `<outDir>/dashboard.html`.
 *
 *   node scripts/build-dashboard.mjs <outDir>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fontFaceCss } from './lib/fonts.mjs';
import { jsonForHtml } from './lib/html.mjs';
import { ensureOutDir, writeFileSafe, readFileNoFollow } from './lib/safe-write.mjs';

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRAND_ICON = path.join(SKILL_ROOT, 'assets/brand/primary/icon.svg');
const THEME_CSS = path.join(SKILL_ROOT, 'shared/theme.css');

function sha256(text) {
  return `'sha256-${crypto.createHash('sha256').update(text, 'utf8').digest('base64')}'`;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function isRealFile(file) {
  const st = fs.lstatSync(file, { throwIfNoEntry: false });
  return !!st && st.isFile() && !st.isSymbolicLink();
}

function summarizeCodemap(file) {
  if (!isRealFile(file)) return null;
  try {
    const cm = JSON.parse(readFileNoFollow(file));
    const nodes = Array.isArray(cm.nodes) ? cm.nodes : [];
    const apis = new Set();
    let fnCount = 0;
    for (const n of nodes) {
      if (Array.isArray(n.apis)) {
        for (const a of n.apis) if (a && a.path) apis.add(`${(a.method || 'GET').toUpperCase()} ${a.path}`);
      }
      if (Array.isArray(n.functions)) fnCount += n.functions.length;
    }
    return {
      name: (cm.project && cm.project.name) || null,
      summary: (cm.project && cm.project.summary) || '',
      summaryId: (cm.i18n && cm.i18n.id && cm.i18n.id['project.summary']) || null,
      parts: nodes.length,
      apiCount: apis.size,
      apiList: [...apis],
      fnCount,
    };
  } catch {
    return null;
  }
}

function buildEntry(slug, itemDir, href, extra = {}) {
  const meta = summarizeCodemap(path.join(itemDir, 'codemap.json'));
  return {
    slug,
    name: (meta && meta.name) || slug,
    summary: (meta && meta.summary) || '',
    summaryId: (meta && meta.summaryId) || null,
    parts: (meta && meta.parts) || 0,
    apiCount: (meta && meta.apiCount) || 0,
    apiList: (meta && meta.apiList) || [],
    fnCount: (meta && meta.fnCount) || 0,
    href,
    ...extra,
  };
}

function scanSubdir(root, sub) {
  const out = [];
  const dir = path.join(root, sub);
  const st = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (!st || !st.isDirectory() || st.isSymbolicLink()) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const slug = entry.name;
    const itemDir = path.join(dir, slug);
    if (isRealFile(path.join(itemDir, 'index.html'))) {
      out.push(buildEntry(slug, itemDir, `${sub}/${encodeURIComponent(slug)}/index.html`));
    }
    // Support per-module plans nested under plans/<initiative>/<module-slug>/
    if (sub === 'plans') {
      for (const child of fs.readdirSync(itemDir, { withFileTypes: true })) {
        if (!child.isDirectory() || child.isSymbolicLink()) continue;
        const modSlug = child.name;
        const modDir = path.join(itemDir, modSlug);
        if (!isRealFile(path.join(modDir, 'index.html'))) continue;
        out.push(buildEntry(
          `${slug}/${modSlug}`,
          modDir,
          `plans/${encodeURIComponent(slug)}/${encodeURIComponent(modSlug)}/index.html`,
          { initiative: slug, moduleSlug: modSlug }
        ));
      }
    }
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

export function collectDashboardData(outDir) {
  const root = path.resolve(outDir);
  const projectName = path.basename(path.dirname(root)) || 'Codebase';

  let overview = null;
  if (isRealFile(path.join(root, 'index.html'))) {
    const meta = summarizeCodemap(path.join(root, 'codemap.json'));
    overview = { href: 'index.html', name: (meta && meta.name) || projectName };
  }

  return {
    projectName: (overview && overview.name) || projectName,
    overview,
    modules: scanSubdir(root, 'modules'),
    plans: scanSubdir(root, 'plans'),
  };
}

export function buildDashboard(outDir) {
  const safeRoot = ensureOutDir(outDir, { create: false });
  const data = collectDashboardData(safeRoot);
  const icon = 'data:image/svg+xml;base64,' + fs.readFileSync(BRAND_ICON).toString('base64');
  const fontsCss = fontFaceCss();
  const themeCss = fs.readFileSync(THEME_CSS, 'utf8');

  const pageCss = `
html, body { margin: 0; min-height: 100%; background: var(--smc-chrome, #090a0e); color: var(--smc-ink, #eef0f6); font-family: var(--smc-font); }
* { box-sizing: border-box; }
a { color: inherit; text-decoration: none; }
.wrap { max-width: 920px; margin: 0 auto; padding: 32px 20px 64px; }
.topbar {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  padding-bottom: 18px; border-bottom: 1px solid var(--smc-hairline, rgba(255,255,255,0.08));
}
.brand { display: flex; align-items: center; gap: 10px; }
.brand img { width: 24px; height: 24px; border-radius: 6px; }
.brand h1 { margin: 0; font: 600 17px/1.2 var(--smc-font); letter-spacing: -0.2px; }
.spacer { flex: 1; }
.search {
  width: 240px; max-width: 100%; height: 34px; padding: 0 11px; border-radius: 8px;
  background: var(--smc-surface-1, #111319); border: 1px solid var(--smc-hairline, rgba(255,255,255,0.1));
  color: var(--smc-ink, #eef0f6); font: 400 12.5px var(--smc-font); outline: none;
}
.search:focus { border-color: #4c8dff; }
.btn {
  display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border-radius: 8px;
  font: 500 12px/1 var(--smc-font); cursor: pointer;
  border: 1px solid var(--smc-hairline-strong, rgba(255,255,255,0.14));
  background: var(--smc-surface-2, #161820); color: var(--smc-ink, #eef0f6);
}
.btn:hover { background: var(--smc-surface-3, #1e212c); }
.lang-toggle {
  display: inline-flex; padding: 2px; border-radius: 8px;
  background: var(--smc-surface-2, #161820); border: 1px solid var(--smc-hairline, rgba(255,255,255,0.1));
}
.lang-opt {
  border: none; background: transparent; color: var(--smc-ink-subtle, #7f8696);
  font: 600 11px/1 var(--smc-mono); padding: 5px 7px; border-radius: 6px; cursor: pointer;
}
.lang-opt.active { background: var(--smc-surface-4, #2b2f3c); color: var(--smc-ink, #eef0f6); }

.sec-h {
  display: flex; align-items: center; gap: 8px; margin: 24px 0 10px;
  font: 600 11.5px/1 var(--smc-font); text-transform: uppercase; letter-spacing: 0.6px; color: var(--smc-ink-subtle, #7f8696);
}
.sec-h .n { font: 500 11.5px var(--smc-mono); color: var(--smc-ink-tertiary, #5f6676); }
.list { display: flex; flex-direction: column; gap: 8px; }
.row {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  padding: 14px 16px; border-radius: 10px;
  background: var(--smc-surface-1, #111319); border: 1px solid var(--smc-hairline, rgba(255,255,255,0.08));
  transition: border-color .12s, background .12s;
}
.row:hover { border-color: rgba(76,141,255,0.5); background: var(--smc-surface-2, #151821); }
.row-main { min-width: 0; flex: 1; }
.row-title { display: flex; align-items: center; gap: 8px; font: 600 14.5px/1.3 var(--smc-font); color: var(--smc-ink, #eef0f6); }
.row-slug { font: 400 11.5px var(--smc-mono); color: var(--smc-ink-subtle, #7f8696); }
.row-sum {
  margin: 4px 0 0; font: 400 12.5px/1.45 var(--smc-font); color: var(--smc-ink-muted, #b4b9c7);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.row-meta {
  flex: 0 0 auto; display: flex; align-items: center; gap: 12px;
  font: 400 11.5px var(--smc-mono); color: var(--smc-ink-subtle, #7f8696);
}
.row-arrow { font: 500 13px var(--smc-font); color: #7ea3ff; }
.badge-plan {
  font: 600 10px/1 var(--smc-mono); padding: 3px 6px; border-radius: 5px;
  background: rgba(155,138,251,0.16); color: #c4b5fd;
}
.empty {
  padding: 32px; text-align: center; border-radius: 10px;
  border: 1px dashed var(--smc-hairline, rgba(255,255,255,0.12));
  color: var(--smc-ink-subtle, #7f8696); font-size: 13px;
}
`;

  const scriptBody = `
(function () {
  'use strict';
  var DATA = JSON.parse(document.getElementById('smc-dash-data').textContent);
  var I18N = {
    en: {
      search: 'Search module or API...',
      overview: 'System Overview',
      modules: 'Modules',
      plans: 'Planned Blueprints',
      empty: 'No analyzed modules found.',
      parts: 'parts', apis: 'APIs', fns: 'fns'
    },
    id: {
      search: 'Cari modul atau API...',
      overview: 'Overview Sistem',
      modules: 'Modul',
      plans: 'Blueprint Rancangan',
      empty: 'Belum ada modul yang cocok.',
      parts: 'bagian', apis: 'API', fns: 'fungsi'
    }
  };
  var state = { lang: 'en', q: '' };
  try { if (localStorage.getItem('smc-lang') === 'id') state.lang = 'id'; } catch (e) {}
  function tr(k) { return (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k; }
  function h(tag, cls, txt) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt != null) el.textContent = String(txt);
    return el;
  }

  function match(item, q) {
    if (!q) return true;
    var hay = [item.name, item.slug, item.initiative || '', item.moduleSlug || '', item.summary, item.summaryId, (item.apiList || []).join(' ')].join(' ').toLowerCase();
    return q.split(/\\s+/).every(function (t) { return hay.indexOf(t) >= 0; });
  }

  function buildRow(item, isPlan) {
    var a = h('a', 'row');
    a.href = item.href;
    var main = h('div', 'row-main');
    var ttl = h('div', 'row-title');
    ttl.appendChild(document.createTextNode(item.name));
    if (isPlan) {
      ttl.appendChild(h('span', 'badge-plan', item.initiative ? ('TO-BE · ' + item.initiative) : 'TO-BE'));
      if (item.moduleSlug) ttl.appendChild(h('span', 'row-slug', item.moduleSlug));
    } else {
      ttl.appendChild(h('span', 'row-slug', item.slug));
    }
    main.appendChild(ttl);
    var sum = (state.lang === 'id' && item.summaryId) ? item.summaryId : item.summary;
    if (sum) main.appendChild(h('p', 'row-sum', sum));

    var meta = h('div', 'row-meta');
    var info = [
      item.parts ? (item.parts + ' ' + tr('parts')) : '',
      item.apiCount ? (item.apiCount + ' ' + tr('apis')) : '',
      item.fnCount ? (item.fnCount + ' ' + tr('fns')) : ''
    ].filter(Boolean).join(' \\u00b7 ');
    if (info) meta.appendChild(h('span', null, info));
    meta.appendChild(h('span', 'row-arrow', '\\u2192'));
    a.append(main, meta);
    return a;
  }

  function renderLists() {
    var host = document.getElementById('lists');
    while (host.firstChild) host.removeChild(host.firstChild);
    var q = state.q.trim().toLowerCase();

    var mods = DATA.modules.filter(function (m) { return match(m, q); });
    var mh = h('h2', 'sec-h', tr('modules'));
    mh.appendChild(h('span', 'n', String(mods.length)));
    host.appendChild(mh);
    if (!mods.length) {
      host.appendChild(h('div', 'empty', tr('empty')));
    } else {
      var list = h('div', 'list');
      mods.forEach(function (m) { list.appendChild(buildRow(m, false)); });
      host.appendChild(list);
    }

    var plans = DATA.plans.filter(function (p) { return match(p, q); });
    if (plans.length) {
      var ph = h('h2', 'sec-h', tr('plans'));
      ph.appendChild(h('span', 'n', String(plans.length)));
      host.appendChild(ph);
      var plist = h('div', 'list');
      plans.forEach(function (p) { plist.appendChild(buildRow(p, true)); });
      host.appendChild(plist);
    }
  }

  function render() {
    var root = document.getElementById('app');
    while (root.firstChild) root.removeChild(root.firstChild);

    var top = h('header', 'topbar');
    var brand = h('div', 'brand');
    var img = h('img'); img.src = document.getElementById('smc-brand').getAttribute('href'); img.alt = '';
    brand.append(img, h('h1', null, DATA.projectName));
    top.appendChild(brand);
    top.appendChild(h('div', 'spacer'));

    var inp = h('input', 'search');
    inp.type = 'search';
    inp.placeholder = tr('search');
    inp.value = state.q;
    inp.oninput = function () { state.q = inp.value; renderLists(); };
    top.appendChild(inp);

    if (DATA.overview && DATA.overview.href) {
      var ov = h('a', 'btn', tr('overview'));
      ov.href = DATA.overview.href;
      top.appendChild(ov);
    }

    var lt = h('div', 'lang-toggle');
    ['en', 'id'].forEach(function (lc) {
      var b = h('button', 'lang-opt' + (state.lang === lc ? ' active' : ''), lc.toUpperCase());
      b.type = 'button';
      b.onclick = function () {
        state.lang = lc;
        try { localStorage.setItem('smc-lang', lc); } catch (e) {}
        render();
      };
      lt.appendChild(b);
    });
    top.appendChild(lt);
    root.appendChild(top);

    var lists = h('div');
    lists.id = 'lists';
    root.appendChild(lists);
    renderLists();
  }

  render();
})();
`;

  const styleBlock = `${fontsCss}\n${themeCss}\n${pageCss}`;
  const csp = [
    "default-src 'none'",
    `script-src ${sha256(scriptBody)}`,
    `style-src ${sha256(styleBlock)}`,
    "img-src 'self' data:",
    "font-src data:",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escapeHtml(data.projectName)} · Show My Code</title>
<link id="smc-brand" rel="icon" type="image/svg+xml" href="${icon}">
<style>${styleBlock}</style>
</head>
<body>
<div class="wrap" id="app"></div>
<script type="application/json" id="smc-dash-data">${jsonForHtml(data)}</script>
<script>${scriptBody}</script>
</body>
</html>
`;

  const outFile = path.join(safeRoot, 'dashboard.html');
  writeFileSafe(outFile, html);
  return { outFile, modules: data.modules.length, plans: data.plans.length, bytes: Buffer.byteLength(html) };
}

const isMain = (() => {
  try {
    return !!process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  const dir = process.argv[2];
  if (!dir || dir === '-h' || dir === '--help') {
    console.log('usage: node scripts/build-dashboard.mjs <show-my-code-outDir>');
    process.exit(dir ? 0 : 1);
  }
  const res = buildDashboard(dir);
  console.log(`✓ dashboard → ${res.outFile} (${res.modules} modules, ${res.plans} plans, ${Math.round(res.bytes / 1024)} KB)`);
}
