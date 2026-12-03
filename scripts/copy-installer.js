const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const installersDir = path.join(rootDir, 'installers');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

if (!fs.existsSync(distDir)) {
  console.error(`Error: dist directory not found at ${distDir}`);
  process.exit(1);
}

const entries = fs.readdirSync(distDir, { withFileTypes: true });
const setupExes = entries
  .filter((entry) => entry.isFile())
  .map((entry) => entry.name)
  .filter(
    (name) =>
      /setup.*\.exe$/i.test(name) &&
      !/\.blockmap$/i.test(name) &&
      name.includes(pkg.version)
  );

if (setupExes.length === 0) {
  console.error(`Error: No *Setup*${pkg.version}*.exe installer found in ${distDir}`);
  process.exit(1);
}

fs.mkdirSync(installersDir, { recursive: true });

for (const fileName of setupExes) {
  const srcPath = path.join(distDir, fileName);
  const destPath = path.join(installersDir, fileName);
  fs.copyFileSync(srcPath, destPath);
  const sizeMb = (fs.statSync(destPath).size / (1024 * 1024)).toFixed(2);
  console.log(`Copied installer: ${destPath} (${sizeMb} MB)`);
}

fs.rmSync(path.join(rootDir, '.build-stage'), { recursive: true, force: true });
