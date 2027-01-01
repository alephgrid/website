import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACEHOLDER, problems } from '../src/integrations/release-guard.mjs';

const hex = 'a'.repeat(64);
const data = (version, digest = `sha256:${hex}`, more = {}) => {
  const file = `alephgrid-${version}-x86_64-pc-windows-msvc.zip`;
  return {
    current: { version },
    channels: [
      { id: 'github-binaries', published: true, artifacts: [{ file, url: `https://example.com/v${version}/${file}`, sha256: hex, size: 5, ...more }] },
      { id: 'docker', published: true, image: `example/alephgrid:${version}`, digest },
    ],
  };
};
test('final data passes', () => assert.deepEqual(problems(data('0.7.0'), ['0.7.0', '0.7.0']), []));
test('a pre-release is refused', () => assert.match(problems(data('0.7.0-rc.1'), ['0.7.0-rc.1']).join(), /pre-release/));
test('the placeholder digest is refused, also with a final version', () => assert.match(problems(data('0.7.0', PLACEHOLDER), ['0.7.0']).join(), /placeholder/));
test('a file of another version, no size, no sum', () => {
  const file = 'alephgrid-0.7.0-rc.1-x86_64-pc-windows-msvc.zip';
  assert.equal(problems(data('0.7.0', undefined, { file, sha256: '', size: 0 }), ['0.7.0']).length, 3);
});
test('a registry file of another version is refused', () => assert.match(problems(data('0.7.0'), ['0.7.0', '0.6.0']).join(), /0\.6\.0/));
