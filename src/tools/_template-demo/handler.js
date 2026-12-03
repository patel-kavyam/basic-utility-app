const fs = require('node:fs');
const fsp = require('node:fs/promises');

function waitAbortable(ms, signal) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error('Aborted');
      err.name = 'AbortError';
      reject(err);
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      const err = new Error('Aborted');
      err.name = 'AbortError';
      reject(err);
    }

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Sample main-process handler demonstrating the standard plugin contract.
 */
module.exports = {
  id: 'sample-tool',

  async processFile({ file, options = {}, settings, batchOutputDir, signal, reportProgress, helpers }) {
    const stepDelay = options.simulateDelay ? 180 : 0;

    reportProgress(20, 'Inspecting file...');
    await waitAbortable(stepDelay, signal);

    const stat = await fsp.stat(file.path);

    if (options.mode === 'dry-run') {
      reportProgress(70, 'Analyzing metadata...');
      await waitAbortable(stepDelay, signal);
      return {
        outputPath: '',
        message: `Dry run OK (${stat.size} bytes)`
      };
    }

    reportProgress(55, 'Resolving safe output path...');
    await waitAbortable(stepDelay, signal);

    const outputPath = helpers.resolveOutputPath({
      inputPath: file.path,
      settings,
      batchOutputDir
    });

    reportProgress(80, 'Writing copy...');
    await waitAbortable(stepDelay, signal);

    // Ensure target does not exist (resolveOutputPath already guarantees uniqueness)
    await fsp.copyFile(file.path, outputPath, fs.constants.COPYFILE_EXCL);

    return {
      outputPath,
      message: `Saved ${outputPath}`
    };
  }
};
