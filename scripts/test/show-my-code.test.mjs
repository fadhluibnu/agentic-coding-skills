import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { validateCodemap } from '../../skills/show-my-code/scripts/validate.mjs';
import { buildMap } from '../../skills/show-my-code/scripts/build-map.mjs';
import { buildDashboard } from '../../skills/show-my-code/scripts/build-dashboard.mjs';

function baseCodemap() {
  return {
    version: 1,
    project: {
      name: 'Demo App',
      tagline: 'Demo tagline',
      summary: 'Demo summary for unit tests.',
      stack: ['TypeScript'],
    },
    layers: [
      { id: 'ui', label: 'UI' },
      { id: 'svc', label: 'Service' },
    ],
    nodes: [
      {
        id: 'page',
        label: 'Detail Page',
        layer: 'ui',
        kind: 'ui',
        summary: 'Displays detail table.',
        files: ['src/DetailPage.ts'],
        apis: [
          {
            method: 'GET',
            path: '/api/v1/items',
            source: 'API.md',
            params: 'cat, page',
            response: '{ data, meta }',
            purpose: 'Load items',
          },
        ],
        functions: [
          {
            name: 'render',
            file: 'src/DetailPage.ts',
            params: '(client)',
            returns: 'View',
            logic: 'Guards empty cat, cleans params, calls GET /api/v1/items, renders view.',
            calls: ['cleanParams', 'client.get'],
            trigger: 'Livewire render cycle',
            mutates: ['forceRefresh = false'],
            participants: [
              { id: 'user', label: 'User', kind: 'actor' },
              { id: 'page', label: 'DetailPage.ts', kind: 'component' },
              { id: 'helpers', label: 'Helpers', kind: 'helper' },
              { id: 'api', label: 'GET /api/v1/items', kind: 'api' },
            ],
            sequence: [
              { kind: 'self', actor: 'page', label: 'Guard: check if cat is empty' },
              { kind: 'return', from: 'page', to: 'user', label: 'Render empty state', branch: 'if cat is empty' },
              { kind: 'call', from: 'page', to: 'helpers', label: 'cleanParams(cat, page)', branch: 'else (cat is set)' },
              { kind: 'call', from: 'page', to: 'api', label: 'GET /api/v1/items', detail: 'params: cat, page', branch: 'else (cat is set)' },
              { kind: 'return', from: 'api', to: 'page', label: '200 OK { data, meta }', branch: 'else (cat is set)' },
              { kind: 'action', actor: 'page', label: 'Reset forceRefresh = false', branch: 'else (cat is set)' },
              { kind: 'return', from: 'page', to: 'user', label: 'Render detail table', branch: 'else (cat is set)' },
            ],
          },
        ],
      },
      { id: 'helpers', label: 'Helpers', layer: 'svc', kind: 'util', summary: 'Shared utilities.', files: ['src/helpers.ts'] },
      { id: 'api-client', label: 'API Client', layer: 'svc', kind: 'api', summary: 'HTTP client.', files: ['src/client.ts'] },
      { id: 'store', label: 'State Store', layer: 'ui', kind: 'logic', summary: 'Client state.', files: ['src/store.ts'] },
    ],
    edges: [
      { from: 'page', to: 'helpers', label: 'uses' },
      { from: 'page', to: 'api-client', label: 'fetches' },
      { from: 'page', to: 'store', label: 'reads' },
    ],
    flows: [
      {
        id: 'load-items',
        title: 'Load items',
        steps: [
          { node: 'page', caption: 'User opens detail page' },
          { node: 'api-client', caption: 'Fetches /api/v1/items' },
        ],
      },
    ],
  };
}

test('validateCodemap accepts valid participants and sequence with flat branch ALT steps (within MAX_DEPTH)', () => {
  const cm = baseCodemap();
  const res = validateCodemap(cm);
  assert.deepEqual(res.errors, []);
});

test('validateCodemap remains backward-compatible with legacy codemaps omitting participants and sequence', () => {
  const cm = baseCodemap();
  delete cm.nodes[0].functions[0].trigger;
  delete cm.nodes[0].functions[0].mutates;
  delete cm.nodes[0].functions[0].participants;
  delete cm.nodes[0].functions[0].sequence;
  const res = validateCodemap(cm);
  assert.deepEqual(res.errors, []);
});

test('validateCodemap rejects invalid sequence kind, unknown participant ref, and secrets in sequence', () => {
  const badKind = baseCodemap();
  badKind.nodes[0].functions[0].sequence[0].kind = 'invalid-kind';
  assert.ok(validateCodemap(badKind).errors.some((e) => /not allowed/i.test(e)));

  const badRef = baseCodemap();
  badRef.nodes[0].functions[0].sequence[2].to = 'missing-participant';
  assert.ok(validateCodemap(badRef).errors.some((e) => /does not match any id/i.test(e)));

  const secretLeak = baseCodemap();
  secretLeak.nodes[0].functions[0].sequence[0].detail = 'token=ghp_1234567890abcdefghijklmnopqrstuvwxyz1234';
  assert.ok(validateCodemap(secretLeak).errors.some((e) => /GitHub token/i.test(e)));
});

test('buildMap produces self-contained HTML with CSP hashes and embedded sequence data', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'smc-seq-test-'));
  try {
    const outFile = path.join(tmp, 'index.html');
    const built = await buildMap({ codemap: baseCodemap(), outFile });
    const html = await fs.readFile(built.outFile, 'utf8');
    assert.match(html, /Content-Security-Policy/);
    assert.match(html, /renderActivitySequence/);
    assert.match(html, /Inspect logic on canvas/);
    assert.match(html, /drillbar/);
    assert.match(html, /lang-toggle/);
    assert.match(html, /localizeCodemap/);
    assert.match(html, /if cat is empty/);
    assert.match(html, /cleanParams\(cat, page\)/);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

test('validateCodemap validates optional i18n.{en,id} flat dictionary and rejects unknown locales or secrets', () => {
  const cm = baseCodemap();
  cm.i18n = {
    id: {
      'project.tagline': 'Tagline bahasa Indonesia',
      'node.page.label': 'Halaman Detail',
      'seq.page.render.1.branch': 'jika cat kosong',
    },
  };
  assert.deepEqual(validateCodemap(cm).errors, []);

  const badLocale = baseCodemap();
  badLocale.i18n = { fr: { 'project.tagline': 'Bonjour' } };
  assert.ok(validateCodemap(badLocale).errors.some((e) => /unknown key|fr/i.test(e)));

  const secretInI18n = baseCodemap();
  secretInI18n.i18n = { id: { 'project.tagline': 'token ghp_1234567890abcdefghijklmnopqrstuvwxyz1234' } };
  assert.ok(validateCodemap(secretInI18n).errors.some((e) => /GitHub token/i.test(e)));
});

test('validateCodemap accepts concrete data flow trace (why/input/output) and enforces length + secret guard', () => {
  const cm = baseCodemap();
  cm.nodes[0].functions[0].sequence[2].why = 'Removes empty/null filters before sending query to backend.';
  cm.nodes[0].functions[0].sequence[2].input = '{ cat: "ONT", page: 1, search: "" }';
  cm.nodes[0].functions[0].sequence[2].output = '{ cat: "ONT", page: 1 }';
  cm.i18n = {
    id: {
      'seq.page.render.2.why': 'Menghapus filter kosong sebelum dikirim ke backend.',
      'seq.page.render.2.input': '{ cat: "ONT", page: 1, search: "" }',
      'seq.page.render.2.output': '{ cat: "ONT", page: 1 }',
    },
  };
  assert.deepEqual(validateCodemap(cm).errors, []);

  const tooLong = baseCodemap();
  tooLong.nodes[0].functions[0].sequence[2].output = 'x'.repeat(241);
  assert.ok(validateCodemap(tooLong).errors.some((e) => /max 240/i.test(e)));

  const secretTrace = baseCodemap();
  secretTrace.nodes[0].functions[0].sequence[2].input = 'email=alice@example.com';
  assert.ok(validateCodemap(secretTrace).errors.some((e) => /email address/i.test(e)));
});

test('buildMap embeds detailsFunctionSummary, lookupCalledFn, and data trace UI', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'smc-trace-test-'));
  try {
    const cm = baseCodemap();
    cm.nodes[0].functions[0].sequence[2].why = 'Cleans query params';
    cm.nodes[0].functions[0].sequence[2].input = '{ cat: "ONT", search: "" }';
    cm.nodes[0].functions[0].sequence[2].output = '{ cat: "ONT" }';
    const built = await buildMap({ codemap: cm, outFile: path.join(tmp, 'index.html') });
    const html = await fs.readFile(built.outFile, 'utf8');
    assert.match(html, /detailsFunctionSummary/);
    assert.match(html, /lookupCalledFn/);
    assert.match(html, /dt-trace-box/);
    assert.match(html, /Cleans query params/);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

test('buildDashboard generates self-contained CSP-valid dashboard.html for overview, modules, and single + nested multi-module plans', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'smc-dash-test-'));
  try {
    const smcRoot = path.join(tmp, 'demo-repo', '.show-my-code');
    const modDir = path.join(smcRoot, 'modules', 'orders');
    const planDir = path.join(smcRoot, 'plans', 'checkout-v2');
    const multiPlanA = path.join(smcRoot, 'plans', 'q2-revamp', 'orders');
    const multiPlanB = path.join(smcRoot, 'plans', 'q2-revamp', 'billing');
    await fs.mkdir(modDir, { recursive: true });
    await fs.mkdir(planDir, { recursive: true });
    await fs.mkdir(multiPlanA, { recursive: true });
    await fs.mkdir(multiPlanB, { recursive: true });

    const cm = baseCodemap();
    await fs.writeFile(path.join(smcRoot, 'index.html'), '<!doctype html><title>Overview</title>');
    await fs.writeFile(path.join(smcRoot, 'codemap.json'), JSON.stringify(cm));
    await fs.writeFile(path.join(modDir, 'index.html'), '<!doctype html><title>Orders</title>');
    await fs.writeFile(path.join(modDir, 'codemap.json'), JSON.stringify({ ...cm, project: { ...cm.project, name: 'Orders Module' } }));
    await fs.writeFile(path.join(planDir, 'index.html'), '<!doctype html><title>Checkout Plan</title>');
    await fs.writeFile(path.join(planDir, 'codemap.json'), JSON.stringify({ ...cm, project: { ...cm.project, name: 'Checkout v2' } }));
    await fs.writeFile(path.join(multiPlanA, 'index.html'), '<!doctype html><title>Orders Plan</title>');
    await fs.writeFile(path.join(multiPlanA, 'codemap.json'), JSON.stringify({ ...cm, project: { ...cm.project, name: 'Orders (Planned)' } }));
    await fs.writeFile(path.join(multiPlanB, 'index.html'), '<!doctype html><title>Billing Plan</title>');
    await fs.writeFile(path.join(multiPlanB, 'codemap.json'), JSON.stringify({ ...cm, project: { ...cm.project, name: 'Billing (Planned)' } }));

    const res = buildDashboard(smcRoot);
    assert.equal(res.modules, 1);
    assert.equal(res.plans, 3);
    const html = await fs.readFile(res.outFile, 'utf8');
    assert.match(html, /Content-Security-Policy/);
    assert.match(html, /Orders Module/);
    assert.match(html, /Checkout v2/);
    assert.match(html, /Orders \(Planned\)/);
    assert.match(html, /Billing \(Planned\)/);
    assert.match(html, /modules\/orders\/index\.html/);
    assert.match(html, /plans\/checkout-v2\/index\.html/);
    assert.match(html, /plans\/q2-revamp\/orders\/index\.html/);
    assert.match(html, /plans\/q2-revamp\/billing\/index\.html/);
    assert.doesNotMatch(html, /\.innerHTML\s*=/);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
