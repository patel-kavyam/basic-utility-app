const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createSettingsStore, DEFAULT_SETTINGS } = require('../src/main/settings-store');
const { expandDroppedPaths, getUniquePath, resolveOutputPath } = require('../src/main/file-helpers');
const { createJobRunner } = require('../src/main/job-runner');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'utility-studio-test-'));
}

test('settings-store creates defaults, persists updates, and sanitizes invalid values', () => {
  const tmpDir = makeTempDir();
  try {
    const store = createSettingsStore(tmpDir);
    const initial = store.get();
    assert.deepEqual(initial, DEFAULT_SETTINGS);
    assert.equal(fs.existsSync(store.getFilePath()), true);

    const updated = store.update({
      theme: 'dark',
      outputMode: 'folder',
      outputFolder: 'C:\\Temp\\Out',
      outputSuffix: '_out<>:',
      pinnedTools: ['sample-tool', 'sample-tool', 'pdf-merge']
    });

    assert.equal(updated.theme, 'dark');
    assert.equal(updated.outputMode, 'folder');
    assert.equal(updated.outputFolder, 'C:\\Temp\\Out');
    assert.equal(updated.outputSuffix, '_out');
    assert.deepEqual(updated.pinnedTools, ['sample-tool', 'pdf-merge']);

    // Reload from disk in a fresh store instance
    const reloaded = createSettingsStore(tmpDir).get();
    assert.deepEqual(reloaded, updated);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('getUniquePath increments counter when target exists and never overwrites', () => {
  const tmpDir = makeTempDir();
  try {
    const baseFile = path.join(tmpDir, 'photo.png');
    assert.equal(getUniquePath(baseFile), baseFile);

    fs.writeFileSync(baseFile, 'a');
    const firstCopy = path.join(tmpDir, 'photo (1).png');
    assert.equal(getUniquePath(baseFile), firstCopy);

    fs.writeFileSync(firstCopy, 'b');
    const secondCopy = path.join(tmpDir, 'photo (2).png');
    assert.equal(getUniquePath(baseFile), secondCopy);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('resolveOutputPath supports alongside, fixed folder, and ask modes', () => {
  const tmpDir = makeTempDir();
  try {
    const srcDir = path.join(tmpDir, 'src');
    const fixedDir = path.join(tmpDir, 'fixed');
    const askDir = path.join(tmpDir, 'ask');
    fs.mkdirSync(srcDir, { recursive: true });
    const inputPath = path.join(srcDir, 'doc.pdf');
    fs.writeFileSync(inputPath, 'pdf');

    const alongsideOut = resolveOutputPath({
      inputPath,
      newExt: '.png',
      settings: { outputMode: 'alongside', outputSuffix: '_converted' }
    });
    assert.equal(alongsideOut, path.join(srcDir, 'doc_converted.png'));

    const folderOut = resolveOutputPath({
      inputPath,
      settings: { outputMode: 'folder', outputFolder: fixedDir, outputSuffix: '_copy' }
    });
    assert.equal(folderOut, path.join(fixedDir, 'doc_copy.pdf'));

    const askOut = resolveOutputPath({
      inputPath,
      settings: { outputMode: 'ask', outputSuffix: '' },
      batchOutputDir: askDir
    });
    assert.equal(askOut, path.join(askDir, 'doc.pdf'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('expandDroppedPaths recursively scans folders, deduplicates, and filters extensions', () => {
  const tmpDir = makeTempDir();
  try {
    const nested = path.join(tmpDir, 'nested');
    fs.mkdirSync(nested, { recursive: true });
    const f1 = path.join(tmpDir, 'a.png');
    const f2 = path.join(tmpDir, 'b.txt');
    const f3 = path.join(nested, 'c.JPG');
    fs.writeFileSync(f1, '1');
    fs.writeFileSync(f2, '22');
    fs.writeFileSync(f3, '333');

    const all = expandDroppedPaths([tmpDir, f1]);
    assert.equal(all.length, 3);

    const imagesOnly = expandDroppedPaths([tmpDir], ['.png', 'jpg']);
    assert.deepEqual(
      imagesOnly.map((f) => f.name).sort(),
      ['a.png', 'c.JPG']
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('job-runner executes batches with progress events and supports cancellation', async () => {
  const runner = createJobRunner();
  const events = [];

  const files = [
    { path: 'C:\\fake\\one.txt', name: 'one.txt' },
    { path: 'C:\\fake\\two.txt', name: 'two.txt' },
    { path: 'C:\\fake\\three.txt', name: 'three.txt' }
  ];

  const handler = {
    async processFile({ file, reportProgress }) {
      reportProgress(50, 'Working');
      if (file.name === 'one.txt') {
        runner.cancelBatch('job-cancel-test');
      }
      return { outputPath: `${file.path}.out`, message: 'OK' };
    }
  };

  const result = await runner.startBatch({
    jobId: 'job-cancel-test',
    toolId: 'test',
    files,
    handler,
    settings: { outputMode: 'alongside' },
    onProgress: (ev) => events.push(ev)
  });

  assert.equal(result.cancelled, true);
  assert.equal(result.results[0].status, 'cancelled');
  assert.equal(result.results[1].status, 'cancelled');
  assert.equal(result.results[2].status, 'cancelled');
  assert.ok(events.some((e) => e.status === 'processing'));
  assert.ok(events.some((e) => e.status === 'cancelled'));
});

test('image converter handler converts PNG to WEBP and JPG via sharp', async () => {
  const sharp = require('sharp');
  const fileHelpers = require('../src/main/file-helpers');
  const imageHandlers = require('../src/tools/images/handler');
  const pngHandler = imageHandlers.find((h) => h.id === 'image-png');
  assert.ok(pngHandler);

  const tmpDir = makeTempDir();
  try {
    const inputPath = path.join(tmpDir, 'sample.png');
    await sharp({
      create: { width: 4, height: 4, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 0.5 } }
    })
      .png()
      .toFile(inputPath);

    const webpResult = await pngHandler.processFile({
      file: { path: inputPath },
      options: { targetFormat: 'webp', quality: 80 },
      settings: { outputMode: 'alongside', outputSuffix: '_converted' },
      batchOutputDir: '',
      reportProgress: () => {},
      helpers: fileHelpers
    });
    assert.equal(path.extname(webpResult.outputPath), '.webp');
    assert.equal(fs.existsSync(webpResult.outputPath), true);

    const jpgResult = await pngHandler.processFile({
      file: { path: inputPath },
      options: { targetFormat: 'jpg', quality: 85 },
      settings: { outputMode: 'alongside', outputSuffix: '_converted' },
      batchOutputDir: '',
      reportProgress: () => {},
      helpers: fileHelpers
    });
    assert.equal(path.extname(jpgResult.outputPath), '.jpg');
    assert.equal(fs.existsSync(jpgResult.outputPath), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
