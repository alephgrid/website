// The installer at /install.sh. It runs here with made-up archives and a made-up home folder. Small stand-ins for
// uname, curl and others come first on its PATH, so it never reaches the network or this computer's own folders.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import releases from '../src/data/releases.json' with { type: 'json' };
import { installScript } from '../src/lib/install-script.mjs';

const HOME = 'https://alephgrid.dev/';
const real = installScript(releases, HOME, true); // the release branch tests its pre-release data too
const all = mkdtempSync(join(tmpdir(), 'install test ')); // with spaces, as some people's folders have
after(() => rmSync(all, { recursive: true, force: true }));

const program = (path, text) => { writeFileSync(path, `#!/bin/sh\n${text}\n`); chmodSync(path, 0o755); };
const FILES = ['alephgrid', 'CHANGELOG.md', 'LICENSE', 'NOTICE', 'README.md', 'THIRD-PARTY-NOTICES.md']; // tools/release/package.sh of the product
const MAC = { s: 'Darwin', m: 'arm64' }, LINUX = { s: 'Linux', m: 'x86_64', libc: 'glibc 2.36' };
const TARGETS = { 'mac-arm64': 'aarch64-apple-darwin', 'mac-x64': 'x86_64-apple-darwin', 'linux-x64': 'x86_64-unknown-linux-gnu', 'linux-arm64': 'aarch64-unknown-linux-gnu' };

/** A computer with its own home folder. */
let n = 0;
function computer({ s, m, libc = '', rosetta = '0', macos = '15.1' } = MAC) {
  const root = join(all, `computer ${n += 1}`), home = join(root, 'home'), stubs = join(root, 'stubs'), tmp = join(root, 'tmp');
  for (const dir of [home, stubs, tmp]) mkdirSync(dir, { recursive: true });
  program(join(stubs, 'uname'), `case "$1" in -s) echo '${s}' ;; -m) echo '${m}' ;; esac`);
  program(join(stubs, 'sysctl'), `echo ${rosetta}`);
  program(join(stubs, 'sw_vers'), `echo ${macos}`);
  program(join(stubs, 'getconf'), libc ? `echo '${libc}'` : 'exit 1');
  for (const tool of ['curl', 'wget', 'sudo']) program(join(stubs, tool), `echo "${tool} $*" >> '${root}/calls'; exit 1`);
  const run = (script, args = [], { shell = 'sh', path = `${stubs}:${process.env.PATH}`, env = {} } = {}) => {
    const done = spawnSync(shell, ['-s', '--', ...args], { input: script, cwd: root, encoding: 'utf8', env: { HOME: home, TMPDIR: tmp, PATH: path, ...env } });
    return { code: done.status, out: done.stdout, err: done.stderr };
  };
  return { root, home, stubs, tmp, run, link: join(home, '.local/bin/alephgrid'), programs: join(home, '.local/share/alephgrid'), untouched: () => assert.deepEqual([readdirSync(home), readdirSync(tmp)], [[], []]) };
}

/** Made-up release data and an archive that goes with it. */
function release(version, { says = `alephgrid ${version}`, target = TARGETS['mac-arm64'], more = () => {}, beside } = {}) {
  const dir = mkdtempSync(join(all, 'release ')), name = `alephgrid-${version}-${target}`;
  mkdirSync(join(dir, name));
  program(join(dir, name, 'alephgrid'), `echo '${says}'`);
  for (const file of FILES.slice(1)) writeFileSync(join(dir, name, file), version);
  more(join(dir, name));
  const archive = join(dir, `${name}.tar.gz`);
  if (beside) writeFileSync(join(dir, beside), '');
  assert.equal(spawnSync('tar', ['-czf', archive, '-C', dir, name, ...(beside ? [beside] : [])]).status, 0);
  const sha256 = createHash('sha256').update(readFileSync(archive)).digest('hex');
  const artifacts = Object.values(TARGETS).map((t) => {
    const file = `alephgrid-${version}-${t}.tar.gz`;
    return { file, sha256: t === target ? sha256 : '0'.repeat(64), url: `https://github.com/alephgrid/alephgrid/releases/download/v${version}/${file}` };
  });
  const data = { current: { version }, channels: [{ id: 'github-binaries', published: true, artifacts }] };
  return { archive, data, sha256, script: installScript(data, HOME, true) };
}
/** The lines it prints to remove things. */
const removal = (out) => [...out.matchAll(/^ {2}((?:rm|rmdir|\(cd) .*)$/gm)].map((m) => m[1]);
const shells = ['sh', 'dash', 'bash'].filter((s) => spawnSync(s, ['-c', ':']).status === 0);

test('it holds the version and the checksums of the release data, and nothing is left to fill in', () => {
  assert.match(real, new RegExp(`^version='${releases.current.version.replaceAll('.', '\\.')}'$`, 'm'));
  const files = releases.channels.find((c) => c.id === 'github-binaries').artifacts.filter((a) => a.os !== 'windows');
  assert.equal(files.length, 4);
  for (const a of files) assert.ok(real.includes(`${a.file}) echo ${a.sha256} ;;`), a.file);
  assert.doesNotMatch(real, /@[A-Z_]+@/);
});

test('every shell can read it', () => {
  for (const shell of shells) assert.equal(spawnSync(shell, ['-n'], { input: real, encoding: 'utf8' }).stderr, '', shell);
});

test('it names no other host than this site and GitHub, and never calls sudo', () => {
  const hosts = new Set([...real.matchAll(/https?:\/\/([^/'"\s:]+)/g)].map((m) => m[1]));
  assert.deepEqual([...hosts].sort(), ['127.0.0.1', 'alephgrid.dev', 'github.com']);
  for (const line of real.split('\n')) if (/\bsudo\b/.test(line)) assert.match(line, /^#|die "run this without sudo/);
});

test('data that is not fit for a script stops the build', () => {
  const change = (f) => { const { data } = release('1.0.0'); f(data, data.channels[0].artifacts[0]); return () => installScript(data, HOME, false); };
  assert.throws(change((d) => { d.current.version = "1.0.0'; rm -rf ~; '"; }), /not a version/);
  assert.throws(change((d, a) => { a.sha256 = ''; }), /no SHA-256/);
  assert.throws(change((d, a) => { a.url = a.url.replace('https:', 'http:'); }), /another address/);
  assert.throws(change((d) => { d.current.version = '1.0.1'; }), /has no alephgrid-1\.0\.1/);
  assert.throws(change((d) => { d.channels[0].published = false; }), /has no alephgrid/);
});

for (const [name, machine, target] of [
  ['a Mac with Apple silicon', MAC, 'mac-arm64'],
  ['a Mac with an Intel chip', { s: 'Darwin', m: 'x86_64' }, 'mac-x64'],
  ['Apple silicon, in a terminal under Rosetta', { s: 'Darwin', m: 'x86_64', rosetta: '1' }, 'mac-arm64'],
  ['Linux on x86_64', LINUX, 'linux-x64'],
  ['Linux on arm64, with the oldest glibc', { s: 'Linux', m: 'aarch64', libc: 'glibc 2.31' }, 'linux-arm64'],
]) {
  test(`a dry run on ${name} names the right file and changes nothing`, () => {
    const pc = computer(machine), { code, out, err } = pc.run(real, ['--dry-run']);
    const a = releases.channels.find((c) => c.id === 'github-binaries').artifacts.find((x) => `${x.os}-${x.arch}` === target);
    assert.equal(code, 0, err);
    assert.ok(out.includes(a.url) && out.includes(a.sha256), out);
    pc.untouched();
    assert.ok(!existsSync(join(pc.root, 'calls')), 'no download');
  });
}

for (const [name, machine, words] of [
  ['Windows', { s: 'MINGW64_NT-10.0', m: 'x86_64' }, /For Windows, see https:\/\/alephgrid\.dev\/download\/#windows/],
  ['another system', { s: 'FreeBSD', m: 'amd64' }, /no Alephgrid program for FreeBSD/],
  ['another processor', { s: 'Linux', m: 'riscv64', libc: 'glibc 2.36' }, /processor riscv64/],
  ['an old glibc', { ...LINUX, libc: 'glibc 2.28' }, /needs glibc 2\.31 or newer. This computer has glibc 2\.28/],
  ['Linux without glibc', { ...LINUX, libc: '' }, /does not seem to use glibc/],
  ['an old macOS', { ...MAC, macos: '10.15.7' }, /needs macOS 11 or newer/],
]) {
  test(`${name} is refused with a reason`, () => {
    const pc = computer(machine), { code, err } = pc.run(real);
    assert.equal(code, 1);
    assert.match(err, words);
    pc.untouched();
  });
}

for (const shell of shells) {
  test(`${shell}: it installs from an archive, and a second time does no harm`, () => {
    const pc = computer(), { archive, script } = release('1.0.0');
    const first = pc.run(script, ['--archive', archive], { shell });
    assert.equal(first.code, 0, first.err);
    assert.equal(spawnSync(pc.link, { encoding: 'utf8' }).stdout, 'alephgrid 1.0.0\n');
    assert.equal(readlinkSync(pc.link), join(pc.programs, '1.0.0/alephgrid'));
    assert.match(first.out, /export PATH="\$HOME\/\.local\/bin:\$PATH"/);
    // Somebody started it in that folder, so their workbooks are there.
    mkdirSync(join(pc.programs, '1.0.0/alephgrid-data'));
    writeFileSync(join(pc.programs, '1.0.0/alephgrid-data/mine'), 'x');
    const second = pc.run(script, ['--archive', archive], { shell });
    assert.equal(second.code, 0, second.err);
    assert.match(second.out, /^Alephgrid 1\.0\.0 is already installed here\. Installing it again\.$/m);
    assert.doesNotMatch(first.out, /already installed/);
    assert.ok(existsSync(join(pc.programs, '1.0.0/alephgrid-data/mine')));
    assert.deepEqual(readdirSync(pc.programs), ['1.0.0']);
    assert.deepEqual(readdirSync(join(pc.home, '.local/bin')), ['alephgrid']);
    assert.deepEqual(readdirSync(pc.home), ['.local'], 'no start-up file of a shell');
    assert.deepEqual(readdirSync(pc.tmp), []);
  });

  test(`${shell}: a wrong checksum stops it, and nothing is left behind`, () => {
    const pc = computer(), { archive, script, sha256 } = release('1.0.0');
    const { code, err } = pc.run(script.replace(sha256, 'f'.repeat(64)), ['--archive', archive], { shell });
    assert.equal(code, 1);
    assert.match(err, /SHA-256 of the file is wrong/);
    pc.untouched();
  });
}

test('the lines it prints to start and remove it work', () => {
  const pc = computer(), { archive, script } = release('1.0.0');
  const { out } = pc.run(script, ['--archive', archive]);
  const sh = (line) => spawnSync('sh', ['-c', line], { encoding: 'utf8' });
  assert.equal(sh(out.match(/^Start it: +(.*)$/m)[1]).stdout, 'alephgrid 1.0.0\n');
  assert.equal(removal(out).length, 3);
  for (const line of removal(out)) assert.equal(sh(line).status, 0, line);
  assert.ok(!existsSync(pc.link) && !existsSync(join(pc.programs, '1.0.0')));
});

test('no printed line can delete workbooks, in this version or the one before', () => {
  for (const line of real.split('\n')) if (/\brm -\w*r/.test(line)) assert.match(line, /^  if \[ -n "\$(work|stage)" \]; then rm -rf "\$\1"; fi$/);
  const pc = computer(), old = release('1.0.0'), next = release('1.1.0');
  const work = (version) => { const dir = join(pc.programs, version, 'alephgrid-data'); mkdirSync(dir); writeFileSync(join(dir, 'book'), 'mine'); return join(dir, 'book'); };
  pc.run(old.script, ['--archive', old.archive]);
  const books = [work('1.0.0')];
  const { out } = pc.run(next.script, ['--archive', next.archive]);
  books.push(work('1.1.0'));
  assert.equal(removal(out).length, 5);
  assert.match(out, /If rmdir says that a folder is not empty, it was left as it is: your workbooks may be in it\./);
  for (const line of removal(out)) assert.equal(spawnSync('sh', ['-c', line]).status === 0, !line.startsWith('rmdir'), line);
  for (const book of books) assert.equal(readFileSync(book, 'utf8'), 'mine');
  for (const version of ['1.0.0', '1.1.0']) assert.deepEqual(readdirSync(join(pc.programs, version)), ['alephgrid-data']);
});

test('with its folder on the PATH, the short name is enough', () => {
  const pc = computer(), { archive, script } = release('1.0.0');
  const { out } = pc.run(script, ['--archive', archive], { path: `${pc.stubs}:${pc.home}/.local/bin:${process.env.PATH}` });
  assert.match(out, /^Start it: +alephgrid$/m);
  assert.doesNotMatch(out, /export PATH/);
});

test('an update leads to the new version and says where the old one is', () => {
  const pc = computer(), old = release('1.0.0'), next = release('1.1.0');
  pc.run(old.script, ['--archive', old.archive]);
  const { code, out, err } = pc.run(next.script, ['--archive', next.archive]);
  assert.equal(code, 0, err);
  assert.equal(spawnSync(pc.link, { encoding: 'utf8' }).stdout, 'alephgrid 1.1.0\n');
  assert.match(out, /Version 1\.0\.0, which you had before, is still there\./);
});

test('an alephgrid from another tool is left alone', () => {
  const { archive, script } = release('1.0.0');
  for (const make of [(at) => writeFileSync(at, 'server'), (at) => symlinkSync('/opt/tool/venvs/alephgrid/bin/alephgrid', at)]) {
    const pc = computer();
    mkdirSync(join(pc.home, '.local/bin'), { recursive: true });
    make(pc.link);
    const was = lstatSync(pc.link).ino, { code, err } = pc.run(script, ['--archive', archive]);
    assert.equal(code, 1);
    assert.match(err, /is there already/);
    assert.equal(lstatSync(pc.link).ino, was);
    assert.ok(!existsSync(pc.programs));
  }
});

test('--dir puts the program there, and refuses a folder with something else in it', () => {
  const { archive, script } = release('1.0.0'), pc = computer();
  assert.equal(pc.run(script, ['--archive', archive, '--dir', 'my apps']).code, 0);
  assert.equal(readlinkSync(pc.link).endsWith('my apps/1.0.0/alephgrid'), true);
  const other = computer();
  mkdirSync(join(other.root, 'x/1.0.0'), { recursive: true });
  for (const name of ['mine', '.mine']) {
    writeFileSync(join(other.root, 'x/1.0.0', name), '');
    assert.match(other.run(script, ['--archive', archive, '--dir', 'x']).err, /with something else in it/);
    assert.deepEqual(readdirSync(join(other.root, 'x/1.0.0')), [name]);
    rmSync(join(other.root, 'x/1.0.0', name));
  }
});

test('it downloads over HTTPS only, from the address in the data', () => {
  const pc = computer(), { archive, script, data } = release('1.0.0');
  program(join(pc.stubs, 'curl'), `echo "$*" > '${pc.root}/calls'\nwhile [ "$1" != -o ]; do shift; done\ncp '${archive}' "$2"`);
  const { code, err } = pc.run(script);
  assert.equal(code, 0, err);
  const call = readFileSync(join(pc.root, 'calls'), 'utf8');
  assert.match(call, /--proto =https --proto-redir =https/);
  assert.ok(call.trim().endsWith(data.channels[0].artifacts.find((a) => a.file.includes('aarch64-apple')).url));
});

test('a download that fails leaves nothing behind', () => {
  const pc = computer(), { code, err } = pc.run(real);
  assert.equal(code, 1);
  assert.match(err, /download did not work/);
  pc.untouched();
});

test('without curl it uses wget; without a checksum tool it downloads nothing', () => {
  const pc = computer(), { archive, script } = release('1.0.0'), few = join(pc.root, 'few');
  mkdirSync(few);
  for (const tool of ['sh', 'awk', 'cat', 'cp', 'cut', 'dirname', 'gzip', 'id', 'ln', 'mkdir', 'mktemp', 'mv', 'readlink', 'rm', 'rmdir', 'sed', 'tar']) {
    symlinkSync(spawnSync('sh', ['-c', `command -v ${tool}`], { encoding: 'utf8' }).stdout.trim(), join(few, tool));
  }
  for (const tool of ['uname', 'sysctl', 'sw_vers', 'getconf']) symlinkSync(join(pc.stubs, tool), join(few, tool));
  program(join(few, 'wget'), `echo wget >> '${pc.root}/calls'\ncp '${archive}' "$2"`);
  const without = pc.run(script, [], { path: few, shell: '/bin/sh' });
  assert.equal(without.code, 1);
  assert.match(without.err, /needs shasum or sha256sum/);
  assert.ok(!existsSync(join(pc.root, 'calls')));
  pc.untouched();
  program(join(few, 'sha256sum'), `'${process.execPath}' -e 'const h=require("crypto").createHash("sha256");process.stdin.on("data",(d)=>h.update(d)).on("end",()=>console.log(h.digest("hex")+"  -"))'`);
  const { code, err } = pc.run(script, [], { path: few, shell: '/bin/sh' });
  assert.equal(code, 0, err);
  assert.equal(readFileSync(join(pc.root, 'calls'), 'utf8'), 'wget\n');
});

test('a program that does not start, or is another version, is not installed', () => {
  const pc = computer(), { archive, script } = release('1.0.0', { says: 'alephgrid 0.9.0' });
  const { code, err } = pc.run(script, ['--archive', archive]);
  assert.equal(code, 1);
  assert.match(err, /says that it is "alephgrid 0\.9\.0", not "alephgrid 1\.0\.0"/);
  pc.untouched();
  const broken = release('1.0.0', { more: (dir) => program(join(dir, 'alephgrid'), 'echo "a library is missing" >&2; exit 1') });
  assert.match(pc.run(broken.script, ['--archive', broken.archive]).err, /does not start on this computer.*\na library is missing/);
});

test('an empty folder is filled, and one with a file of the same name as ours is left alone', () => {
  const { archive, script } = release('1.0.0');
  const pc = computer();
  mkdirSync(join(pc.programs, '1.0.0'), { recursive: true });
  assert.equal(pc.run(script, ['--archive', archive]).code, 0);
  assert.deepEqual(readdirSync(join(pc.programs, '1.0.0')).sort(), [...FILES].sort());
  for (const [name, make] of [['README.md', (at) => writeFileSync(at, 'mine')], ['LICENSE', mkdirSync], ['alephgrid', mkdirSync]]) {
    const other = computer(), folder = join(other.programs, '1.0.0');
    mkdirSync(folder, { recursive: true });
    make(join(folder, name));
    assert.match(other.run(script, ['--archive', archive]).err, /with something else in it/, name);
    assert.deepEqual(readdirSync(folder), [name]);
    if (name === 'README.md') assert.equal(readFileSync(join(folder, name), 'utf8'), 'mine');
  }
});

test('Ctrl+C and a closed terminal, while it downloads or unpacks, leave nothing behind', async () => {
  const { archive, script } = release('1.0.0');
  for (const shell of shells) for (const tool of ['curl', 'tar']) for (const [signal, status] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
    const pc = computer();
    program(join(pc.stubs, tool), `echo started > '${pc.root}/calls'\nsleep 0.3`);
    const child = spawn(shell, ['-s', '--', ...(tool === 'tar' ? ['--archive', archive] : [])], { cwd: pc.root, stdio: ['pipe', 'ignore', 'pipe'], env: { HOME: pc.home, TMPDIR: pc.tmp, PATH: `${pc.stubs}:${process.env.PATH}` } });
    let err = '';
    child.stderr.on('data', (text) => { err += text; });
    const closed = new Promise((done) => child.on('close', done));
    child.stdin.end(script);
    for (let i = 0; i < 500 && !existsSync(join(pc.root, 'calls')); i += 1) await new Promise((done) => setTimeout(done, 20));
    child.kill(signal);
    assert.equal(await closed, status, `${shell} ${tool} ${signal}`);
    assert.match(err, /^Stopped\. Nothing was installed\.$/m);
    pc.untouched();
  }
});

test('a run that fails takes away the folders it made, and no other', () => {
  const { archive, script } = release('1.0.0', { says: 'alephgrid 0.9.0' });
  const pc = computer();
  mkdirSync(join(pc.home, '.local/bin'), { recursive: true }); // empty, but not made by this run
  pc.run(script, ['--archive', archive]);
  assert.deepEqual(readdirSync(join(pc.home, '.local')), ['bin']);
});

test('a slash at the end of --dir makes no difference', () => {
  const pc = computer(), { archive, script } = release('1.0.0');
  for (const dir of ['apps//', 'apps', 'apps/']) {
    const { code, err } = pc.run(script, ['--archive', archive, '--dir', dir]);
    assert.equal(code, 0, err);
    assert.ok(readlinkSync(pc.link).endsWith('/apps/1.0.0/alephgrid'));
  }
});

test('a link that leads to a folder, or deeper than a version, is not ours', () => {
  const { archive, script } = release('1.0.0');
  const folder = (at) => mkdirSync(at, { recursive: true });
  for (const [to, make] of [['0.9.0/alephgrid', folder], ['a/b/alephgrid', (at) => { folder(join(at, '..')); writeFileSync(at, ''); }]]) {
    const pc = computer();
    make(join(pc.programs, to));
    folder(join(pc.home, '.local/bin'));
    symlinkSync(join(pc.programs, to), pc.link);
    assert.match(pc.run(script, ['--archive', archive]).err, /is there already/);
    assert.equal(readlinkSync(pc.link), join(pc.programs, to));
  }
});

test('an archive must hold exactly one folder with the six files', () => {
  const file = (name) => (dir) => writeFileSync(join(dir, name), '');
  for (const [what, more] of [
    ['a folder', (dir) => mkdirSync(join(dir, 'docs'))],
    ['one more file', file('extra')],
    ['a hidden file', file('.hidden')],
    ['two of the names in one', file('LICENSE NOTICE')],
    ['a file less', (dir) => rmSync(join(dir, 'NOTICE'))],
    ['a link', (dir) => { rmSync(join(dir, 'NOTICE')); symlinkSync('LICENSE', join(dir, 'NOTICE')); }],
  ]) {
    const pc = computer(), { archive, script } = release('1.0.0', { more });
    assert.match(pc.run(script, ['--archive', archive]).err, /does not hold what a release of Alephgrid holds/, what);
    pc.untouched();
  }
  for (const beside of ['beside', '.beside']) {
    const pc = computer(), { archive, script } = release('1.0.0', { beside });
    assert.match(pc.run(script, ['--archive', archive]).err, /does not hold what a release of Alephgrid holds/, beside);
    pc.untouched();
  }
});

test('a pre-release is refused, unless this is a look on your own computer', () => {
  const { data } = release('1.0.0-rc.1');
  assert.throws(() => installScript(data, HOME, false), /is a pre-release/);
  assert.match(installScript(data, HOME, true), /^version='1\.0\.0-rc\.1'$/m);
  assert.throws(() => installScript(release('1.0.0').data, 'http://example.com/'), /not an address/);
});

test('sudo, an unknown option and an option without its value are refused', () => {
  const pc = computer();
  program(join(pc.stubs, 'id'), 'echo 0');
  assert.match(pc.run(real, [], { env: { SUDO_USER: 'me' } }).err, /without sudo/);
  assert.match(pc.run(real, ['--version', '0.5.0']).err, /unknown option --version/);
  assert.match(pc.run(real, ['--dir']).err, /needs a value/);
  pc.untouched();
});

test('a script that was cut off runs nothing', () => {
  const pc = computer(), { script, archive } = release('1.0.0'), end = script.trimEnd().length;
  const cuts = [...Array.from({ length: 24 }, (_, i) => end - 1 - i), ...Array.from({ length: 24 }, (_, i) => Math.floor((end * (i + 1)) / 25))];
  for (const at of cuts) pc.run(script.slice(0, at), ['--archive', archive]);
  pc.untouched();
});
