import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { isPassing, toRuleError } from '../src/app/core/api-errors.ts';
import { RULE_CODES, RuleError } from '../src/app/core/rules.ts';
import { STRINGS } from '../src/app/core/strings.ts';

test('a refusal keeps the code and detail of the server', () => {
  const refused = toRuleError({ status: 409, error: { code: 'slot_full', detail: '2' } });
  assert.equal(refused.code, 'slot_full');
  assert.equal(refused.detail, '2');
});
test('problems without a known code get one from the status', () => {
  const codeFor = (status: number, error: unknown = null) => toRuleError({ status, error }).code;
  assert.equal(codeFor(0), 'offline');
  assert.equal(codeFor(401), 'signed_out');
  assert.equal(codeFor(429), 'too_many');
  assert.equal(codeFor(502, '<html>Bad gateway</html>'), 'offline');
  assert.equal(codeFor(500, { code: 'brand_new' }), 'server_error');
  assert.equal(codeFor(418), 'server_error');
});
test('a request that takes too long has its own message', () => {
  assert.equal(toRuleError({ name: 'TimeoutError' }).code, 'slow');
});
test('a RuleError passes through unchanged', () => {
  const refused = new RuleError('not_found');
  assert.equal(toRuleError(refused), refused);
});
test('only a passing problem is tried again', () => {
  assert.ok(isPassing({ status: 0 }));
  assert.ok(isPassing({ status: 503, error: null }));
  assert.ok(!isPassing({ status: 503, error: { code: 'sms_off', detail: '' } }));
  assert.ok(!isPassing({ status: 404 }));
  assert.ok(!isPassing({ name: 'TimeoutError' }));
});
test('every error code has a text in both languages', () => {
  const texts: Record<string, readonly string[]> = STRINGS;
  for (const code of RULE_CODES)
    assert.ok(texts[`e_${code}`]?.every(Boolean), `strings.ts has no e_${code}`);
});
test('the app knows every code the server can send', () => {
  const folder = new URL('../../webapi/TempleBooking.Api/', import.meta.url);
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(
    (name) => name.endsWith('.cs') && !/(^|\/)(bin|obj)\//.test(name),
  );
  const code = files.map((name) => readFileSync(new URL(name, folder), 'utf8')).join('\n');
  const found = [
    ...code.matchAll(/(?:RuleException|ApiError)\("([a-z_]+)"|whenDuplicate: "([a-z_]+)"/g),
  ].map((match) => match[1] ?? match[2]);
  assert.ok(found.length > 30);
  for (const name of new Set(found))
    assert.ok((RULE_CODES as readonly string[]).includes(name), `rules.ts has no ${name}`);
});
