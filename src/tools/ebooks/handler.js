const { spawn } = require('node:child_process');

const EBOOK_TOOL_IDS = ['ebook-all', 'ebook-epub', 'ebook-mobi', 'ebook-other'];

function runCalibreConvert(args, signal) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ebook-convert', args, { windowsHide: true });

    const onAbort = () => {
      proc.kill('SIGTERM');
      const err = new Error('Aborted');
      err.name = 'AbortError';
      reject(err);
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    proc.on('error', (err) => {
      signal?.removeEventListener('abort', onAbort);
      if (err.code === 'ENOENT') {
        reject(new Error('Calibre (ebook-convert) is not installed or not on PATH.'));
      } else {
        reject(err);
      }
    });

    proc.on('close', (code) => {
      signal?.removeEventListener('abort', onAbort);
      if (code === 0) resolve();
      else reject(new Error(`ebook-convert exited with code ${code}`));
    });
  });
}

function createEbookHandler(id) {
  return {
    id,
    writesOutput: true,

    async processFile({ file, options = {}, settings, batchOutputDir, signal, reportProgress, helpers }) {
      const targetFormat = String(options.targetFormat || 'epub').toLowerCase();
      const outputPath = helpers.resolveOutputPath({
        inputPath: file.path,
        newExt: `.${targetFormat}`,
        settings,
        batchOutputDir
      });

      reportProgress(30, `Converting to ${targetFormat.toUpperCase()}...`);
      await runCalibreConvert([file.path, outputPath], signal);
      return { outputPath, message: `Saved ${outputPath}` };
    }
  };
}

module.exports = EBOOK_TOOL_IDS.map(createEbookHandler);
