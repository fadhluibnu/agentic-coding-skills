/*
 * Show My Code — shared SVG map renderer (browser only, plain script).
 * Builds the map into an <svg> using DOM APIs + textContent only (never innerHTML
 * with data), so text from codemap.json can't inject markup.
 *
 *   const refs = SMCRender.renderMap(svgEl, codemap, L, { edgeLabels: true, fit: true, theme: 'dark' })
 *     fit: trim labels to card width · theme: 'light' adds class smc-light to the svg (pair with layout(..., {theme:'light'}))
 *   refs = {
 *     root,                                // <g class="smc-root">
 *     columns: [{ id, g, label, count, dot, lane }],   // Linear board header: dot + label + count; lane = column bg (opts.lanes !== false)
 *     nodes:   { [id]: { g, bg, icon, label, sub, glow } },   // g has data-node-id, transform translate(x,y)
 *     edges:   [{ index, from, to, g, path, labelG }],       // g has data-edge-index
 *     layers:  { columns: <g>, edges: <g>, nodes: <g>, overlay: <g> }  // overlay: empty, for flow pulses etc.
 *   }
 *   SMCRender.ICONS[kind] -> svg path "d" in a 24x24 box
 *   SMCRender.el(tag, attrs, parent)        -> SVG element helper
 */
(function (root) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  var ICONS = {
    ui: 'M3 5h18v14H3z M3 9h18 M6 7h.01 M8.5 7h.01',
    api: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M13.5 5l-3 14',
    logic: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 8l4 2.25v4.5L12 17l-4-2.25v-4.5z',
    data: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    auth: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3 M12 15v2',
    external: 'M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.6 4.2 4.2 0 0 0 7 18z',
    config: 'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 5v4 M9 15v4',
    job: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3.5 2.5',
    util: 'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8'
  };

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(n);
    return n;
  }

  function hexA(hex, a) {
    if (!/^#?[0-9a-f]{6}$/i.test(String(hex))) return 'rgba(138,143,152,' + a + ')';
    var h = hex.replace('#', '');
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function truncate(s, max) {
    s = String(s == null ? '' : s);
    return s.length > max ? s.slice(0, max - 1) + '\u2026' : s;
  }

  function subLabel(node) {
    var f = String((node.files && node.files[0]) || node.kind || '');
    return f.length > 48 ? '\u2026' + f.slice(-47) : f;
  }

  function metaLabel(node) {
    var apis = Array.isArray(node.apis) ? node.apis : [];
    var fns = Array.isArray(node.functions) ? node.functions : [];
    if (!apis.length && !fns.length) return '';
    var parts = [];
    if (apis.length) {
      var first = apis[0];
      var ep = (first.method ? first.method + ' ' : '') + (first.path || '');
      if (ep.length > 26) ep = ep.slice(0, 25) + '\u2026';
      parts.push(apis.length > 1 ? ep + ' +' + (apis.length - 1) : ep);
    }
    if (fns.length) {
      parts.push(fns.length + (fns.length === 1 ? ' fn' : ' fns'));
    }
    return parts.join(' \u00b7 ');
  }

  // Fit a <text> into maxW: first shrink the font (down to minPx), then trim.
  // fromStart=true trims the beginning (keeps the useful end of file paths).
  // Needs a rendered document; silently does nothing otherwise.
  function fitText(t, maxW, minPx, fromStart) {
    try {
      if (!t.getComputedTextLength || t.getComputedTextLength() <= maxW) return;
      var px = parseFloat(getComputedStyle(t).fontSize) || 16;
      minPx = minPx || px;
      var g = 0;
      while (t.getComputedTextLength() > maxW && px > minPx && g++ < 40) {
        px = Math.max(minPx, px - 0.5);
        t.style.fontSize = px + 'px';
      }
      if (t.getComputedTextLength() <= maxW) return;
      var full = t.textContent;
      var cut = function (k) {
        return fromStart ? '\u2026' + full.slice(full.length - k).replace(/^\s+/, '')
                         : full.slice(0, k).replace(/\s+$/, '') + '\u2026';
      };
      var lo = 1, hi = full.length;
      while (lo < hi) {
        var mid = (lo + hi + 1) >> 1;
        t.textContent = cut(mid);
        if (t.getComputedTextLength() <= maxW) lo = mid; else hi = mid - 1;
      }
      var out = cut(lo);
      if (fromStart) {
        // Prefer cutting at a path boundary: "…/notes/route.ts", not "…api/notes/route.ts" cut mid-word.
        var body = out.slice(1);
        var slash = body.indexOf('/');
        if (slash > 0 && slash < body.length - 1) out = '\u2026' + body.slice(slash);
      }
      t.textContent = out;
    } catch (e) { /* not rendered: keep char-based truncation */ }
  }

  function renderMap(svg, codemap, L, opts) {
    opts = opts || {};
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', '0 0 ' + L.width + ' ' + L.height);
    svg.setAttribute('class', ((svg.getAttribute('class') || '').replace(/\bsmc-(svg|light)\b/g, '') + ' smc-svg' + (opts.theme === 'light' ? ' smc-light' : '')).replace(/\s+/g, ' ').trim());

    var defs = el('defs', null, svg);
    // Arrowhead marker (neutral). Highlighted edges can use #smc-arrow-strong / #smc-arrow-accent.
    var light = opts.theme === 'light';
    [['smc-arrow', light ? '#b3b7bf' : '#4a4d55'], ['smc-arrow-strong', light ? '#6f737c' : '#9a9ea8'], ['smc-arrow-accent', light ? '#0050f0' : '#7ea3ff']].forEach(function (a) {
      var m = el('marker', { id: a[0], viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M1,1.5 L8.5,5 L1,8.5 z', fill: a[1] }, m);
    });
    // Soft glow filter (video only; the map uses rings, not glows)
    var f = el('filter', { id: 'smc-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 8, result: 'b' }, f);
    var merge = el('feMerge', null, f);
    el('feMergeNode', { in: 'b' }, merge);
    el('feMergeNode', { in: 'SourceGraphic' }, merge);

    var rootG = el('g', { class: 'smc-root' }, svg);
    var gCols = el('g', { class: 'smc-columns' }, rootG);
    var gEdges = el('g', { class: 'smc-edges' }, rootG);
    var gNodes = el('g', { class: 'smc-nodes' }, rootG);
    var gOverlay = el('g', { class: 'smc-overlay' }, rootG);

    // Count nodes per column for Linear-board-style headers: "● Server  4"
    var perCol = {};
    Object.keys(L.nodes).forEach(function (id) { var c = L.nodes[id].col; perCol[c] = (perCol[c] || 0) + 1; });
    var nodeBottom = 0;
    Object.keys(L.nodes).forEach(function (id) { var n = L.nodes[id]; nodeBottom = Math.max(nodeBottom, n.y + n.h); });

    var columns = L.columns.map(function (c) {
      var g = el('g', { class: 'smc-col', 'data-col-id': c.id }, gCols);
      var ly = c.labelY || L.labelY || 70;
      var lane = null;
      if (opts.lanes !== false) {
        lane = el('rect', { class: 'smc-lane', x: c.x - 12, y: ly - 26, width: L.nodeW + 24, height: Math.max(80, nodeBottom - ly + 40), rx: 12 }, g);
      }
      var dot = el('circle', { class: 'smc-col-dot', cx: c.x + 5, cy: ly - 4.5, r: 4, fill: c.color }, g);
      var label = el('text', { class: 'smc-col-label', x: c.x + 17, y: ly }, g);
      label.textContent = truncate(c.label, 22);
      var count = el('text', { class: 'smc-col-count', x: c.x + 17, y: ly }, g);
      count.textContent = String(perCol[c.index] || 0);
      try { count.setAttribute('x', String(c.x + 17 + label.getComputedTextLength() + 8)); } catch (e) { /* not rendered */ }
      return { id: c.id, g: g, label: label, count: count, dot: dot, lane: lane, rule: dot };
    });

    var edges = L.edges.map(function (e) {
      var g = el('g', { class: 'smc-edge-g', 'data-edge-index': e.index, 'data-from': e.from, 'data-to': e.to }, gEdges);
      var path = el('path', { class: 'smc-edge', d: e.d, 'marker-end': 'url(#smc-arrow)' }, g);
      var labelG = null;
      if (opts.edgeLabels !== false && e.label) {
        labelG = el('g', { class: 'smc-edge-label-g', transform: 'translate(' + e.mid.x + ',' + e.mid.y + ')' }, g);
        var t = truncate(e.label, 24);
        var bgR = el('rect', { class: 'smc-edge-label-bg', x: -20, y: -10, width: 40, height: 20, rx: 6 }, labelG);
        var tx = el('text', { class: 'smc-edge-label', x: 0, y: 3.8, 'text-anchor': 'middle' }, labelG);
        tx.textContent = t;
        var w = Math.max(30, t.length * 6 + 16);
        try { w = tx.getComputedTextLength() + 16; } catch (err) { /* not rendered */ }
        bgR.setAttribute('x', String(-w / 2)); bgR.setAttribute('width', String(w));
      }
      return { index: e.index, from: e.from, to: e.to, g: g, path: path, labelG: labelG };
    });

    var nodes = {};
    Object.keys(L.nodes).forEach(function (id) {
      var n = L.nodes[id];
      var data = n.node || {};
      var g = el('g', { class: 'smc-node', 'data-node-id': id, 'data-kind': data.kind || 'util', transform: 'translate(' + n.x + ',' + n.y + ')' }, gNodes);
      // Selection / activity ring (Linear focus ring: accent, no blur). Video may add filter="url(#smc-glow)".
      var glow = el('rect', { class: 'smc-node-glow', x: -3, y: -3, width: n.w + 6, height: n.h + 6, rx: 13, fill: 'none', stroke: n.color, 'stroke-width': 2, opacity: 0 }, g);
      var bg = el('rect', { class: 'smc-node-bg', x: 0.5, y: 0.5, width: n.w - 1, height: n.h - 1, rx: 10 }, g);
      el('rect', { class: 'smc-node-hl', x: 10, y: 1, width: n.w - 20, height: 1 }, g); // top edge highlight
      var ic = 32, icx = 14, icy = (n.h - ic) / 2;
      var iconG = el('g', { class: 'smc-node-icon', transform: 'translate(' + icx + ',' + icy + ')' }, g);
      el('rect', { class: 'smc-node-icon-bg', x: 0.5, y: 0.5, width: ic - 1, height: ic - 1, rx: 8, fill: hexA(n.color, 0.1), stroke: hexA(n.color, 0.22) }, iconG);
      el('path', { d: ICONS[data.kind] || ICONS.util, transform: 'translate(7,7) scale(0.75)', fill: 'none', stroke: n.color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, iconG);
      var tx0 = icx + ic + 12;
      var metaText = metaLabel(data);
      var hasMeta = Boolean(metaText);
      var labelY = hasMeta ? 27 : (n.h / 2 - 2.5);
      var subY = hasMeta ? 44 : (n.h / 2 + 14);
      var label = el('text', { class: 'smc-node-label', x: tx0, y: labelY }, g);
      label.textContent = truncate(data.label || id, 26);
      var sub = el('text', { class: 'smc-node-sub', x: tx0, y: subY }, g);
      sub.textContent = subLabel(data);
      // Remember the full text and the fit budget, so refit() can redo it once web fonts apply.
      label.setAttribute('data-full', label.textContent); label.setAttribute('data-fit', [n.w - tx0 - 12, 13, 0].join(','));
      sub.setAttribute('data-full', sub.textContent); sub.setAttribute('data-fit', [n.w - tx0 - 12, 10, 1].join(','));
      if (opts.fit !== false) { fitText(label, n.w - tx0 - 12, 13, false); fitText(sub, n.w - tx0 - 12, 10, true); }
      var meta = null;
      if (hasMeta) {
        meta = el('text', { class: 'smc-node-meta', x: tx0, y: 65, fill: n.color }, g);
        meta.textContent = metaText;
        meta.setAttribute('data-full', metaText);
        meta.setAttribute('data-fit', [n.w - tx0 - 12, 9.5, 0].join(','));
        if (opts.fit !== false) fitText(meta, n.w - tx0 - 12, 9.5, false);
      }
      nodes[id] = { g: g, bg: bg, icon: iconG, label: label, sub: sub, meta: meta, glow: glow };
    });

    return {
      root: rootG,
      columns: columns,
      nodes: nodes,
      edges: edges,
      layers: { columns: gCols, edges: gEdges, nodes: gNodes, overlay: gOverlay }
    };
  }

  // Re-fit every card label from its full text. Measuring before web fonts apply uses a
  // fallback font with different widths, so pages call this once document.fonts settles.
  function refit(refs) {
    if (!refs || !refs.nodes) return;
    Object.keys(refs.nodes).forEach(function (id) {
      var r = refs.nodes[id];
      [r.label, r.sub, r.meta].forEach(function (t) {
        if (!t || !t.hasAttribute('data-full')) return;
        var f = String(t.getAttribute('data-fit') || '').split(',').map(Number);
        if (!(f[0] > 0)) return;
        t.style.fontSize = '';
        t.textContent = t.getAttribute('data-full');
        fitText(t, f[0], f[1], f[2] === 1);
      });
    });
  }

  var PART_COLORS = {
    actor: '#9b8afb',
    component: '#26b5ce',
    helper: '#f2c94c',
    api: '#4cb782',
    data: '#f2994a'
  };

  function wrapLines(text, maxChars) {
    var words = String(text == null ? '' : text).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!cur) {
        if (w.length > maxChars) {
          lines.push(w.slice(0, maxChars - 1) + '\u2026');
        } else {
          cur = w;
        }
      } else if (cur.length + 1 + w.length <= maxChars) {
        cur += ' ' + w;
      } else {
        lines.push(cur);
        if (w.length > maxChars) {
          lines.push(w.slice(0, maxChars - 1) + '\u2026');
          cur = '';
        } else {
          cur = w;
        }
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function findHelperOwner(codemap, labelOrCall) {
    var q = String(labelOrCall || '').toLowerCase();
    var list = (codemap && codemap.nodes) || [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (String(n.label || '').toLowerCase() === q) return n;
      var fns = n.functions || [];
      for (var j = 0; j < fns.length; j++) {
        if (String(fns[j].name || '').toLowerCase() === q) return n;
      }
    }
    return null;
  }

  /**
   * Auto-synthesize participants + chronological sequence when a legacy codemap.json
   * only provides `logic`, `calls`, and `apis`.
   */
  function synthesizeSequence(codemap, node, fn) {
    if (Array.isArray(fn.participants) && fn.participants.length >= 2 && Array.isArray(fn.sequence) && fn.sequence.length >= 1) {
      return { participants: fn.participants, sequence: fn.sequence };
    }
    var participants = [
      { id: 'caller', label: fn.trigger ? truncate(fn.trigger, 26) : 'User / Caller', kind: 'actor' },
      { id: 'self', label: truncate(fn.file || node.label || 'Component', 26), kind: 'component' }
    ];
    var calls = Array.isArray(fn.calls) ? fn.calls : [];
    var apis = Array.isArray(node.apis) ? node.apis : [];
    var hasHelper = calls.some(function (c) { return c !== 'client.get' && c !== 'view' && c !== 'dispatch'; });
    var matchedApis = apis.filter(function (a) {
      var hay = (String(fn.logic || '') + ' ' + calls.join(' ')).toLowerCase();
      var seg = String(a.path || '').split('/').pop().toLowerCase();
      return (seg && hay.indexOf(seg) >= 0) ||
        (calls.indexOf('client.get') >= 0 && String(a.path || '').indexOf('export') < 0) ||
        (calls.indexOf('LivewireApiClient.apiLink') >= 0 && String(a.path || '').indexOf('export') >= 0);
    });
    if (hasHelper) {
      var helperOwner = null;
      for (var i = 0; i < calls.length; i++) {
        var o = findHelperOwner(codemap, calls[i]);
        if (o && o.id !== node.id) { helperOwner = o; break; }
      }
      participants.push({ id: 'helpers', label: truncate(helperOwner ? helperOwner.label : 'Helpers', 26), kind: 'helper' });
    }
    if (matchedApis.length) {
      var firstApi = matchedApis[0];
      participants.push({ id: 'api', label: truncate((firstApi.method || 'GET') + ' ' + firstApi.path, 28), kind: 'api' });
    }

    var seq = [];
    seq.push({ kind: 'call', from: 'caller', to: 'self', label: fn.name + (fn.params || '()') });
    var clauses = String(fn.logic || '').split(/(?:,\s+and\s+|,\s+)/i).map(function (s) { return s.trim().replace(/\.$/, ''); }).filter(Boolean);
    if (clauses.length) {
      clauses.forEach(function (cl) {
        seq.push({ kind: 'action', actor: 'self', label: cl.charAt(0).toUpperCase() + cl.slice(1) });
      });
    }
    calls.forEach(function (c) {
      if (c === 'client.get' || c === 'view' || c === 'dispatch') return;
      if (hasHelper) {
        seq.push({ kind: 'call', from: 'self', to: 'helpers', label: c + '()' });
        seq.push({ kind: 'return', from: 'helpers', to: 'self', label: 'returns result' });
      }
    });
    matchedApis.forEach(function (a) {
      seq.push({ kind: 'call', from: 'self', to: 'api', label: String(a.method || 'GET').toUpperCase() + ' ' + a.path, detail: a.params ? ('params: ' + a.params) : undefined });
      seq.push({ kind: 'return', from: 'api', to: 'self', label: a.response ? truncate(a.response, 54) : '200 OK', detail: a.source ? ('Doc: ' + a.source) : undefined });
    });
    seq.push({ kind: 'return', from: 'self', to: 'caller', label: 'returns ' + (fn.returns || 'void') });
    return { participants: participants, sequence: seq };
  }

  /**
   * Render a chronological top-to-bottom Hybrid Activity + Sequence Diagram for one function
   * directly inside the main #map SVG (DOM APIs + textContent only; zero innerHTML).
   */
  function renderActivitySequence(svg, codemap, nodeId, fnIndex, opts) {
    opts = opts || {};
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var light = opts.theme === 'light';
    svg.setAttribute('class', ((svg.getAttribute('class') || '').replace(/\bsmc-(svg|light)\b/g, '') + ' smc-svg' + (light ? ' smc-light' : '')).replace(/\s+/g, ' ').trim());

    var node = null;
    ((codemap && codemap.nodes) || []).forEach(function (n) { if (n.id === nodeId) node = n; });
    if (!node) return null;
    var fns = Array.isArray(node.functions) ? node.functions : [];
    var idx = (typeof fnIndex === 'number' && fnIndex >= 0 && fnIndex < fns.length) ? fnIndex : 0;
    var fn = fns[idx];
    if (!fn) return null;

    var resolved = synthesizeSequence(codemap, node, fn);
    var participants = resolved.participants;
    var sequence = resolved.sequence;

    var defs = el('defs', null, svg);
    [
      ['smc-seq-arrow', light ? '#4a4d55' : '#9aa3b5'],
      ['smc-seq-arrow-accent', '#26b5ce'],
      ['smc-seq-arrow-emerald', '#4cb782'],
      ['smc-seq-arrow-amber', '#f2c94c'],
      ['smc-seq-arrow-violet', '#9b8afb']
    ].forEach(function (a) {
      var m = el('marker', { id: a[0], viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto' }, defs);
      el('path', { d: 'M1,1.5 L8.5,5 L1,8.5 z', fill: a[1] }, m);
    });

    var rootG = el('g', { class: 'smc-root smc-seq-root' }, svg);
    var gLanes = el('g', { class: 'smc-seq-lanes' }, rootG);
    var gAlts = el('g', { class: 'smc-seq-alts' }, rootG);
    var gLines = el('g', { class: 'smc-seq-lifelines' }, rootG);
    var gSteps = el('g', { class: 'smc-seq-steps' }, rootG);
    var gHeads = el('g', { class: 'smc-seq-heads' }, rootG);

    var laneW = 296;
    var padX = 56;
    var headY = 28, headH = 54, headW = 240;
    var pMap = {};
    var pList = participants.map(function (p, i) {
      var cx = padX + i * laneW + laneW / 2;
      var color = PART_COLORS[p.kind] || '#9b8afb';
      var owner = p.kind === 'helper' ? findHelperOwner(codemap, p.label) : null;
      if (owner && owner.id === nodeId) owner = null;
      var rec = { id: p.id, label: p.label, kind: p.kind, index: i, cx: cx, laneX: padX + i * laneW, color: color, owner: owner, firstY: null, lastY: null };
      pMap[p.id] = rec;
      return rec;
    });
    var fallbackP = pList[0];
    function getP(id) { return (id && pMap[id]) || fallbackP; }

    var totalW = padX * 2 + pList.length * laneW;
    var curY = headY + headH + 42;

    // 1. Start node (solid black/accent circle ala Activity Diagram)
    var firstStep = sequence[0];
    var startActor = getP(firstStep ? (firstStep.actor || firstStep.from) : pList[0].id);
    var startY = curY;
    curY += 46;

    // 2. Measure every step & group consecutive `branch` steps into ALT frames
    var altBlocks = [];
    var curAlt = null;
    var stepGeom = [];

    sequence.forEach(function (st, si) {
      var br = st.branch ? String(st.branch).trim() : '';
      if (br) {
        if (!curAlt) {
          curAlt = { startY: curY - 4, branches: [{ label: br, y: curY - 4, stepIndices: [] }], endY: curY };
          altBlocks.push(curAlt);
          curY += 30;
        } else if (curAlt.branches[curAlt.branches.length - 1].label !== br) {
          curAlt.branches.push({ label: br, y: curY - 4, stepIndices: [] });
          curY += 32;
        }
        curAlt.branches[curAlt.branches.length - 1].stepIndices.push(si);
      } else if (curAlt) {
        curAlt.endY = curY + 4;
        curAlt = null;
        curY += 18;
      }

      var h = 52;
      var lines = [];
      var detailLines = [];
      if (st.kind === 'action') {
        lines = wrapLines(st.label, 28);
        detailLines = st.detail ? wrapLines(st.detail, 30).slice(0, 2) : [];
        h = Math.max(46, 22 + lines.length * 16 + (detailLines.length ? 4 + detailLines.length * 13 : 0));
      } else if (st.kind === 'self') {
        lines = wrapLines(st.label, 26);
        h = Math.max(54, 24 + lines.length * 15);
      } else {
        // call / return horizontal arrow
        lines = wrapLines(st.label, 34);
        detailLines = st.detail ? wrapLines(st.detail, 40).slice(0, 1) : [];
        h = Math.max(52, 28 + lines.length * 15 + (detailLines.length ? 15 : 0));
      }

      var y = curY;
      var midY = y + h / 2;
      var pFrom = getP(st.actor || st.from);
      var pTo = getP(st.to || st.actor || st.from);
      [pFrom, pTo].forEach(function (pr) {
        if (pr.firstY === null) pr.firstY = y;
        pr.lastY = y + h;
      });

      stepGeom.push({ index: si, step: st, y: y, h: h, midY: midY, lines: lines, detailLines: detailLines, pFrom: pFrom, pTo: pTo });
      curY += h + 16;
      if (curAlt) curAlt.endY = curY;
    });
    if (curAlt) {
      curAlt.endY = curY + 2;
      curY += 20;
    }

    // 3. End node (bullseye circle ala Activity Diagram)
    var lastGeom = stepGeom[stepGeom.length - 1];
    var endActor = lastGeom ? lastGeom.pTo : startActor;
    var endY = curY + 24;
    var bottomY = endY + 46;

    // Draw Swimlane backgrounds + vertical lifelines + activation bars
    pList.forEach(function (p) {
      el('rect', { class: 'smc-seq-lane-bg', x: p.laneX + 8, y: headY + headH + 8, width: laneW - 16, height: bottomY - (headY + headH + 16), rx: 10 }, gLanes);
      el('line', { class: 'smc-seq-lifeline', x1: p.cx, y1: headY + headH, x2: p.cx, y2: bottomY - 12 }, gLines);
      if (p.firstY !== null && p.lastY !== null) {
        el('rect', {
          class: 'smc-seq-actbar',
          x: p.cx - 5, y: p.firstY - 4, width: 10, height: Math.max(24, p.lastY - p.firstY + 8), rx: 3,
          fill: hexA(p.color, 0.24), stroke: hexA(p.color, 0.65)
        }, gLines);
      }
    });

    // Draw ALT / IF-ELSE frames behind steps
    altBlocks.forEach(function (alt) {
      var ax = padX + 12, aw = totalW - padX * 2 - 24;
      var ag = el('g', { class: 'smc-seq-alt' }, gAlts);
      el('rect', { class: 'smc-seq-alt-box', x: ax, y: alt.startY, width: aw, height: Math.max(40, alt.endY - alt.startY), rx: 10 }, ag);
      // Top-left ALT tag
      el('path', { class: 'smc-seq-alt-tag', d: 'M' + ax + ',' + (alt.startY + 10) + ' Q' + ax + ',' + alt.startY + ' ' + (ax + 10) + ',' + alt.startY + ' L' + (ax + 44) + ',' + alt.startY + ' L' + (ax + 44) + ',' + (alt.startY + 14) + ' L' + (ax + 36) + ',' + (alt.startY + 22) + ' L' + ax + ',' + (alt.startY + 22) + ' Z' }, ag);
      var tagT = el('text', { class: 'smc-seq-alt-lbl', x: ax + 10, y: alt.startY + 14.5 }, ag);
      tagT.textContent = 'ALT';
      alt.branches.forEach(function (br, bi) {
        if (bi > 0) {
          el('line', { class: 'smc-seq-alt-div', x1: ax, y1: br.y, x2: ax + aw, y2: br.y }, ag);
        }
        var condT = el('text', { class: 'smc-seq-alt-cond', x: bi === 0 ? (ax + 54) : (ax + 14), y: br.y + 15.5 }, ag);
        condT.textContent = '[' + br.label + ']';
      });
    });

    // Draw Participant headers (clickable / double-clickable for cross-module helper jump)
    var items = {};
    pList.forEach(function (p) {
      var hid = 'part-' + p.id;
      var hx = p.cx - headW / 2;
      var hg = el('g', { class: 'smc-node smc-seq-item smc-seq-head', 'data-seq-id': hid, transform: 'translate(' + hx + ',' + headY + ')' }, gHeads);
      el('rect', { class: 'smc-node-glow', x: -3, y: -3, width: headW + 6, height: headH + 6, rx: 12, fill: 'none', stroke: p.color, 'stroke-width': 2, opacity: 0 }, hg);
      el('rect', { class: 'smc-node-bg', x: 0.5, y: 0.5, width: headW - 1, height: headH - 1, rx: 10 }, hg);
      el('rect', { x: 10, y: 1, width: headW - 20, height: 2.5, rx: 1, fill: p.color }, hg);
      var kt = el('text', { class: 'smc-fn-k', x: headW / 2, y: 18, 'text-anchor': 'middle', fill: p.color }, hg);
      kt.textContent = p.owner ? ('HELPER \u2197 ' + p.owner.label.toUpperCase()) : p.kind.toUpperCase();
      var lt = el('text', { class: 'smc-node-label', x: headW / 2, y: 37, 'text-anchor': 'middle' }, hg);
      lt.textContent = truncate(p.label, 26);
      items[hid] = { g: hg, kind: 'participant', data: p };
    });

    // Draw ● Start node + downward arrow to first step
    var startWord = opts.lang === 'id' ? 'Mulai' : 'Start';
    var endWord = opts.lang === 'id' ? 'Selesai' : 'End';
    var startG = el('g', { class: 'smc-seq-start' }, gSteps);
    el('circle', { cx: startActor.cx, cy: startY, r: 10, fill: startActor.color }, startG);
    var stLbl = el('text', { class: 'smc-seq-term-lbl', x: startActor.cx + 18, y: startY + 4 }, startG);
    stLbl.textContent = startWord + (fn.trigger ? ': ' + truncate(fn.trigger, 30) : '');
    if (stepGeom.length) {
      el('line', { class: 'smc-seq-flow-arrow', x1: startActor.cx, y1: startY + 11, x2: startActor.cx, y2: stepGeom[0].y - 3, 'marker-end': 'url(#smc-seq-arrow-violet)' }, startG);
    }

    // Draw chronological steps (action / self / call / return)
    stepGeom.forEach(function (sg) {
      var st = sg.step;
      var sid = 'step-' + sg.index;
      var g = el('g', { class: 'smc-node smc-seq-item', 'data-seq-id': sid }, gSteps);
      var num = String(sg.index + 1);

      if (st.kind === 'action') {
        var bw = 246, bx = sg.pFrom.cx - bw / 2;
        el('rect', { class: 'smc-node-glow', x: bx - 3, y: sg.y - 3, width: bw + 6, height: sg.h + 6, rx: 14, fill: 'none', stroke: sg.pFrom.color, 'stroke-width': 2, opacity: 0 }, g);
        el('rect', { class: 'smc-seq-action-bg', x: bx, y: sg.y, width: bw, height: sg.h, rx: 11, stroke: hexA(sg.pFrom.color, 0.45) }, g);
        // Step number badge
        el('circle', { cx: bx + 15, cy: sg.y + 15, r: 8, fill: hexA(sg.pFrom.color, 0.2) }, g);
        var nt = el('text', { class: 'smc-seq-num', x: bx + 15, y: sg.y + 18.5, 'text-anchor': 'middle', fill: sg.pFrom.color }, g);
        nt.textContent = num;
        var ty = sg.y + 19;
        sg.lines.forEach(function (ln, li) {
          var t = el('text', { class: 'smc-seq-action-txt', x: li === 0 ? (bx + 29) : (bx + 14), y: ty }, g);
          t.textContent = ln;
          ty += 16;
        });
        sg.detailLines.forEach(function (ln) {
          var dt = el('text', { class: 'smc-api-kv', x: bx + 14, y: ty + 1 }, g);
          dt.textContent = ln;
          ty += 13;
        });
      } else if (st.kind === 'self') {
        var sx = sg.pFrom.cx;
        var loopW = 34, y1 = sg.y + 10, y2 = sg.y + sg.h - 10;
        var dLoop = 'M' + (sx + 5) + ',' + y1 + ' L' + (sx + loopW) + ',' + y1 + ' L' + (sx + loopW) + ',' + y2 + ' L' + (sx + 8) + ',' + y2;
        el('path', { class: 'smc-seq-call-line', d: dLoop, stroke: sg.pFrom.color, 'marker-end': 'url(#smc-seq-arrow-accent)' }, g);
        var pillX = sx + loopW + 8, pillW = 192;
        el('rect', { class: 'smc-node-glow', x: pillX - 3, y: sg.y - 2, width: pillW + 6, height: sg.h + 4, rx: 10, fill: 'none', stroke: sg.pFrom.color, 'stroke-width': 2, opacity: 0 }, g);
        el('rect', { class: 'smc-seq-self-bg', x: pillX, y: sg.y + 1, width: pillW, height: sg.h - 2, rx: 8 }, g);
        var ty2 = sg.y + 18;
        sg.lines.forEach(function (ln, li) {
          var t = el('text', { class: 'smc-seq-action-txt', x: pillX + 10, y: ty2 }, g);
          t.textContent = (li === 0 ? (num + '. ') : '') + ln;
          ty2 += 15;
        });
      } else {
        // Horizontal call (solid) or return (dashed) arrow across swimlanes
        var isRet = st.kind === 'return';
        var xA = sg.pFrom.cx, xB = sg.pTo.cx;
        if (xA === xB) xB = xA + 160;
        var dir = xB > xA ? 1 : -1;
        var xStart = xA + dir * 6;
        var xEnd = xB - dir * 8;
        var ay = sg.y + sg.h - (sg.detailLines.length ? 22 : 12);
        var arrowColor = isRet ? '#9aa3b5' : (sg.pTo.kind === 'api' ? '#4cb782' : (sg.pTo.kind === 'helper' ? '#f2c94c' : '#26b5ce'));
        var arrowMarker = isRet ? 'smc-seq-arrow' : (sg.pTo.kind === 'api' ? 'smc-seq-arrow-emerald' : (sg.pTo.kind === 'helper' ? 'smc-seq-arrow-amber' : 'smc-seq-arrow-accent'));
        el('line', {
          class: isRet ? 'smc-seq-ret-line' : 'smc-seq-call-line',
          x1: xStart, y1: ay, x2: xEnd, y2: ay,
          stroke: arrowColor,
          'marker-end': 'url(#' + arrowMarker + ')'
        }, g);
        // Clickable hit target + label pill above arrow (never clips long labels)
        var midX = (xStart + xEnd) / 2;
        var maxLineLen = sg.lines.reduce(function (mx, ln, li) { return Math.max(mx, ln.length + (li === 0 ? (num.length + 2) : 0)); }, 12);
        var spanW = Math.max(180, Math.abs(xEnd - xStart) - 14);
        var labelW = Math.min(spanW, Math.max(136, Math.round(maxLineLen * 6.9 + 22)));
        var pillH = 12 + sg.lines.length * 14.5;
        var pillY = ay - pillH - 6;
        el('rect', { class: 'smc-node-glow', x: midX - labelW / 2 - 3, y: pillY - 3, width: labelW + 6, height: pillH + 6, rx: 9, fill: 'none', stroke: arrowColor, 'stroke-width': 2, opacity: 0 }, g);
        el('rect', { class: 'smc-seq-msg-bg', x: midX - labelW / 2, y: pillY, width: labelW, height: pillH, rx: 6 }, g);
        sg.lines.forEach(function (ln, li) {
          var t = el('text', { class: isRet ? 'smc-seq-ret-txt' : 'smc-seq-call-txt', x: midX, y: pillY + 15 + li * 14.5, 'text-anchor': 'middle' }, g);
          t.textContent = (li === 0 ? (num + '. ') : '') + ln;
        });
        if (sg.detailLines.length) {
          var dt2 = el('text', { class: 'smc-api-kv', x: midX, y: ay + 14, 'text-anchor': 'middle' }, g);
          dt2.textContent = sg.detailLines[0];
        }
      }

      items[sid] = { g: g, kind: 'step', index: sg.index, data: st, from: sg.pFrom, to: sg.pTo };
    });

    // Draw ◉ End node (bullseye circle ala Activity Diagram)
    var endG = el('g', { class: 'smc-seq-end' }, gSteps);
    if (lastGeom) {
      el('line', { class: 'smc-seq-flow-arrow', x1: endActor.cx, y1: lastGeom.y + lastGeom.h + 2, x2: endActor.cx, y2: endY - 14, 'marker-end': 'url(#smc-seq-arrow)' }, endG);
    }
    el('circle', { cx: endActor.cx, cy: endY, r: 12, fill: 'none', stroke: endActor.color, 'stroke-width': 2 }, endG);
    el('circle', { cx: endActor.cx, cy: endY, r: 6.5, fill: endActor.color }, endG);
    var endLbl = el('text', { class: 'smc-seq-term-lbl', x: endActor.cx + 20, y: endY + 4 }, endG);
    endLbl.textContent = endWord + ' (' + (fn.returns || 'void') + ')';

    return {
      root: rootG,
      items: items,
      width: totalW,
      height: bottomY,
      participants: pList,
      steps: stepGeom,
      node: node,
      fn: fn,
      fnIndex: idx
    };
  }

  root.SMCRender = { renderMap: renderMap, renderActivitySequence: renderActivitySequence, refit: refit, ICONS: ICONS, el: el, hexA: hexA, truncate: truncate, fitText: fitText };
})(typeof globalThis !== 'undefined' ? globalThis : this);
