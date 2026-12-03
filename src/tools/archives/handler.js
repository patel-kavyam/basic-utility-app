const fsp = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');
const { promisify } = require('node:util');
const JSZip = require('jszip');

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);

const ARCHIVE_TOOL_IDS = ['archive-all', 'archive-zip', 'archive-gz', 'archive-other'];

function createArchiveHandler(id) {
  return {
    id,
    writesOutput: true,

    async processFile({ file, options = {}, settings, batchOutputDir, reportProgress, helpers }) {
      const targetFormat = String(options.targetFormat || 'zip').toLowerCase();
      const ext = path.extname(file.path).toLowerCase();

      reportProgress(25, 'Reading file...');
      const data = await fsp.readFile(file.path);

      if (targetFormat === 'zip') {
        const outputPath = helpers.resolveOutputPath({
          inputPath: file.path,
          newExt: '.zip',
          settings,
          batchOutputDir
        });
        const zip = new JSZip();
        zip.file(path.basename(file.path), data);
        reportProgress(70, 'Compressing ZIP...');
        const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
        await fsp.writeFile(outputPath, buf);
        return { outputPath, message: `Saved ${outputPath}` };
      }

      if (targetFormat === 'gz') {
        const outputPath = helpers.resolveOutputPath({
          inputPath: file.path,
          newExt: `${ext}.gz`,
          settings,
          batchOutputDir
        });
        reportProgress(70, 'Compressing GZIP...');
        const buf = await gzip(data);
        await fsp.writeFile(outputPath, buf);
        return { outputPath, message: `Saved ${outputPath}` };
      }

      if (targetFormat === 'extract') {
        if (ext === '.gz') {
          const outName = path.basename(file.path, '.gz');
          const outputPath = helpers.resolveOutputPath({
            inputPath: path.join(path.dirname(file.path), outName),
            settings,
            batchOutputDir
          });
          const buf = await gunzip(data);
          await fsp.writeFile(outputPath, buf);
          return { outputPath, message: `Extracted ${outputPath}` };
        }

        if (ext === '.zip') {
          const zip = await JSZip.loadAsync(data);
          const extractDir = path.join(
            batchOutputDir || path.dirname(file.path),
            `${path.basename(file.path, '.zip')}_extracted`
          );
          await fsp.mkdir(extractDir, { recursive: true });
          const names = Object.keys(zip.files);
          for (const name of names) {
            const entry = zip.files[name];
            if (entry.dir) continue;
            const dest = path.join(extractDir, path.basename(name));
            const content = await entry.async('nodebuffer');
            await fsp.writeFile(dest, content);
          }
          return { outputPath: extractDir, message: `Extracted ${names.length} item(s) to ${extractDir}` };
        }

        throw new Error(`Extraction for ${ext} requires 7-Zip or WinRAR.`);
      }

      throw new Error(`Unsupported archive action: ${targetFormat}`);
    }
  };
}

module.exports = ARCHIVE_TOOL_IDS.map(createArchiveHandler);
