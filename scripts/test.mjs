import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ensureRuntime } from '@lynx-js/lynxtron/runtime-manager';

const { executablePath } = await ensureRuntime({ variant: 'devtool' });
const env = { ...process.env, MF_SMOKE: '1' };

function build(...args) {
  const result = spawnSync(process.execPath, ['scripts/build.mjs', ...args], {
    env,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, 'Build failed: ' + args.join(' '));
}

function hostHash() {
  return createHash('sha256')
    .update(readFileSync('dist/test/host/main.lynx.bundle'))
    .digest('hex');
}

function checkLaunch(version, palette) {
  const result = spawnSync(executablePath, ['.'], {
    env,
    timeout: 30000,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const lines = result.stdout.split(/\r?\n/);
  const lazy = lines.find((line) =>
    line.startsWith('bundle mf://local/catalog/lazy-bundle/'),
  );
  assert.ok(lazy, result.stdout);
  for (const expected of [
    'bundle mf://local/host/main.lynx.bundle',
    'manifest catalog',
    'bundle mf://local/catalog/catalog.lynx.bundle',
  ])
    assert.ok(
      lines.includes(expected),
      'Missing ' + expected + '\n' + result.stdout,
    );
  function events(name) {
    const prefix = 'renderer ' + name + ' ';
    return lines
      .filter((line) => line.startsWith(prefix))
      .map((line) => JSON.parse(line.slice(prefix.length)));
  }
  assert.deepEqual(events('catalog-imported'), [{ version }]);
  assert.deepEqual(events('catalog-mounted'), [{ version, palette }]);
  const size = lines.findLast((line) => line.startsWith('window-size '));
  assert.ok(size, 'Window stayed at the loading height');
  assert.ok(
    Number(size.split(' ')[2]) >= 400,
    'Window clips the palette: ' + size,
  );
  const swatches = events('swatch-layout').filter(
    (rect) => rect.width > 0 && rect.height > 0,
  );
  assert.equal(new Set(swatches.map((rect) => rect.color)).size, 5);
  assert.equal(new Set(swatches.map((rect) => rect.left)).size, 5);
  console.log('Mounted', version, palette, lazy);
  return lazy;
}

build('host');
const host = hostHash();
build('catalog', 'v1');
const first = checkLaunch('v1', 'Desert sunset');
build('catalog', 'v2');
const second = checkLaunch('v2', 'Alpine lake');
assert.notEqual(first, second, 'Expected a new content-hashed lazy bundle');
assert.equal(hostHash(), host, 'The remote build changed the host');
console.log('PASS — two catalog versions, unchanged host SHA-256', host);
