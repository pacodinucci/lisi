import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresDiagnosisStore } from '../../src/modules/diagnosis/server/store.ts';
import { DIAGNOSIS_RESEND_SAFE_RETRY_MS } from '../../src/modules/diagnosis/server/policy.ts';

test('pending listing prioritizes eligible records before LIMIT so expired backlog cannot starve retries', async () => {
  const now = new Date('2026-02-01T10:00:00Z');
  let query;
  let params;
  const pool = { query: async (sql, values) => { query = sql; params = values; return { rows: [] }; } };
  assert.deepEqual(await createPostgresDiagnosisStore(pool).listPending({ limit: 25, now }), []);
  // SQL-boundary probe only: the optional PostgreSQL integration asserts actual ordering.
  assert.match(query, /order by\s*\(created_at\s*>=\s*\$2\)\s*desc,\s*created_at\s*asc\s*limit\s*\$1/i);
  assert.equal(params[0], 25);
  assert.equal(params[1].toISOString(), new Date(now.getTime() - DIAGNOSIS_RESEND_SAFE_RETRY_MS).toISOString());
});
