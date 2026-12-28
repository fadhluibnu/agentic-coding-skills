import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { validateCodemap } from '../../skills/show-my-code/scripts/validate.mjs';
import { buildMap } from '../../skills/show-my-code/scripts/build-map.mjs';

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
