import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

import { setup, toV2Model } from '../dist/src/plugin-v2.js';
import { sanitizeChatPayload } from '../dist/src/http-sanitize.js';
import { normalizeCompactionConfig } from '../dist/src/plugin.js';

const DEAD_BASE_URL = 'http://127.0.0.1:1/v1';

function makeDataHome() {
  const dataHome = join(tmpdir(), `omniroute-compaction-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  mkdirSync(join(dataHome, 'opencode'), { recursive: true });
  return dataHome;
}

function withAuthEnv({ dataHome, envKey } = {}) {
  const prev = { xdg: process.env.XDG_DATA_HOME, key: process.env.OMNIROUTE_API_KEY };
  if (dataHome) process.env.XDG_DATA_HOME = dataHome;
  else delete process.env.XDG_DATA_HOME;
  if (envKey === null || envKey === undefined) delete process.env.OMNIROUTE_API_KEY;
  else process.env.OMNIROUTE_API_KEY = envKey;
  return () => {
    if (prev.xdg === undefined) delete process.env.XDG_DATA_HOME;
    else process.env.XDG_DATA_HOME = prev.xdg;
    if (prev.key === undefined) delete process.env.OMNIROUTE_API_KEY;
    else process.env.OMNIROUTE_API_KEY = prev.key;
  };
}

function makeCtx({ options = {}, connection = null, credential = null } = {}) {
  const calls = { added: undefined, updated: undefined, providerReload: 0, hooks: [] };
  const ctx = {
    options,
    integration: {
      connection: { active: async () => connection, resolve: async () => credential },
      transform: async (cb) => cb({
        method: { update: () => {} },
        get: () => null,
        update: (id, mut) => { calls.updated = { id, mut }; },
      }),
    },
    provider: {
      transform: async (cb) => cb({
        get: () => null,
        add: (arg) => { calls.added = arg; },
        update: (id, mut) => { calls.updated = { id, mut }; },
      }),
      reload: async () => { calls.providerReload += 1; },
    },
    event: { subscribe: async function* () {} },
    session: {
      hook: async (_kind, fn, filter) => {
        calls.hooks.push({ kind: _kind, fn, filter });
        return { dispose: async () => {} };
      },
    },
  };
  return { ctx, calls };
}

test('V2 responses mode defaults provider compaction to native', async () => {
  const dataHome = makeDataHome();
  const restore = withAuthEnv({ dataHome, envKey: 'test-key' });
  try {
    const { ctx, calls } = makeCtx({ options: { baseURL: DEAD_BASE_URL, apiMode: 'responses' } });
    const dispose = await setup(ctx);
    try {
      assert.equal(calls.added.info.settings.compaction?.type, 'native');
      assert.equal(calls.added.info.settings.baseURL, DEAD_BASE_URL);
      assert.ok(Array.isArray(calls.added.models) && calls.added.models.length > 0);
      assert.equal(calls.added.models[0].settings?.compaction?.type, 'native');
      assert.match(String(calls.added.info.headers?.['x-codex-beta-features'] ?? ''), /remote_compaction_v2/);
    } finally {
      await dispose();
    }
  } finally {
    restore();
    rmSync(dataHome, { recursive: true, force: true });
  }
});

test('V2 chat mode does not force native compaction by default', async () => {
  const dataHome = makeDataHome();
  const restore = withAuthEnv({ dataHome, envKey: 'test-key' });
  try {
    const { ctx, calls } = makeCtx({ options: { baseURL: DEAD_BASE_URL, apiMode: 'chat' } });
    const dispose = await setup(ctx);
    try {
      assert.equal(calls.added.info.settings.compaction, undefined);
    } finally {
      await dispose();
    }
  } finally {
    restore();
    rmSync(dataHome, { recursive: true, force: true });
  }
});

test('V2 compaction option can be disabled or set to summary', async () => {
  const dataHome = makeDataHome();
  const restore = withAuthEnv({ dataHome, envKey: 'test-key' });
  try {
    const disabled = makeCtx({ options: { baseURL: DEAD_BASE_URL, apiMode: 'responses', compaction: false } });
    const disposeDisabled = await setup(disabled.ctx);
    try {
      assert.equal(disabled.calls.added.info.settings.compaction, undefined);
    } finally {
      await disposeDisabled();
    }

    const summary = makeCtx({ options: { baseURL: DEAD_BASE_URL, apiMode: 'responses', compaction: 'summary' } });
    const disposeSummary = await setup(summary.ctx);
    try {
      assert.deepEqual(summary.calls.added.info.settings.compaction, { type: 'summary' });
    } finally {
      await disposeSummary();
    }
  } finally {
    restore();
    rmSync(dataHome, { recursive: true, force: true });
  }
});

test('normalizeCompactionConfig accepts OpenCode object shape', () => {
  assert.deepEqual(normalizeCompactionConfig({ type: 'native' }, 'chat'), { type: 'native' });
  assert.deepEqual(normalizeCompactionConfig({ type: 'summary' }, 'responses'), { type: 'summary' });
  assert.equal(normalizeCompactionConfig(false, 'responses'), false);
});

test('toV2Model tolerates a null compaction value without throwing', () => {
  const model = toV2Model(
    { id: 'test-model', name: 'Test Model' },
    { baseUrl: DEAD_BASE_URL, apiKey: '', apiMode: 'responses', compaction: null },
  );
  assert.equal(model.settings, undefined);
});

test('responses sanitizer preserves compaction_trigger input items', () => {
  const body = JSON.stringify({
    model: 'gpt-6.2-sol',
    input: [
      { role: 'user', content: [{ type: 'input_text', text: 'hello' }] },
      { type: 'compaction_trigger' },
    ],
    stream: true,
  });
  const sanitized = sanitizeChatPayload(body, 'http://127.0.0.1:1/v1/responses');
  // no rewrite needed, so sanitizer may return undefined (meaning unchanged) or the same payload
  const parsed = JSON.parse(sanitized ?? body);
  assert.equal(parsed.input[1].type, 'compaction_trigger');
  assert.equal(parsed.stream, true);
});
