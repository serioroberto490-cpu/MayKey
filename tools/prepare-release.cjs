const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { version, productName } = require('../package.json');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const archive = path.join(dist, 'releases', `v${version}`);

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function readOrMissing(read) {
  try {
    return await read();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function inspect(kind) {
  const name = `${productName}-${kind}-${version}.exe`;
  const installer = path.join(root, 'build', 'windows', name);
  const size = (await fsp.stat(installer)).size;
  const productVersion = execFileSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command',
    '(Get-Item -LiteralPath $env:MAYKEY_SETUP).VersionInfo.ProductVersion',
  ], { env: { ...process.env, MAYKEY_SETUP: installer }, encoding: 'utf8' }).trim();
  assert.ok([version, `${version}.0`].includes(productVersion), `Versione di ${name} non valida: ${productVersion}`);

  const digest = await sha256(installer);
  return { name, sha256: digest, size_bytes: size };
}

async function prepare() {
  const artifacts = await Promise.all(['Setup', 'Portable'].map(inspect));
  const manifest = { version, artifacts, source_commit: null };
  const metadata = new Map([
    [path.join(archive, 'release.json'), `${JSON.stringify(manifest, null, 2)}\n`],
  ]);
  const missingPackages = [];
  const missingMetadata = new Map();
  for (const { name, sha256: digest } of artifacts) {
    metadata.set(path.join(archive, `${name}.sha256`), `${digest}  ${name}\n`);
    const installer = path.join(root, 'build', 'windows', name);
    for (const file of [path.join(archive, name), path.join(dist, name)]) {
      const existing = await readOrMissing(() => sha256(file));
      if (existing === null) missingPackages.push({ installer, file, digest });
      else assert.equal(existing, digest, `Il pacchetto esistente è diverso: ${file}`);
    }
  }
  for (const [file, text] of metadata) {
    const existing = await readOrMissing(() => fsp.readFile(file, 'utf8'));
    if (existing === null) missingMetadata.set(file, text);
    else assert.equal(existing, text, `I metadati esistenti sono diversi: ${file}`);
  }

  await fsp.mkdir(archive, { recursive: true });
  for (const { installer, file, digest } of missingPackages) {
    await fsp.copyFile(installer, file, fs.constants.COPYFILE_EXCL);
    assert.equal(await sha256(file), digest, `Checksum dopo la copia non valido: ${file}`);
  }
  for (const [file, text] of missingMetadata) await fsp.writeFile(file, text, { flag: 'wx' });
  console.log(archive, artifacts);
}

prepare().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
