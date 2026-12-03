const fileHelpers = require('./file-helpers');

/**
 * Creates a batch job coordinator supporting per-file progress and cancellation.
 */
function createJobRunner() {
  const activeJobs = new Map();

  /**
   * Starts a batch job sequentially over the provided files.
   * @param {{
   *   jobId: string,
   *   toolId: string,
   *   files: Array<{ path: string, name?: string, ext?: string, size?: number }>,
   *   options?: Record<string, unknown>,
   *   handler: { processFile: Function, writesOutput?: boolean },
   *   settings: Record<string, unknown>,
   *   promptForFolder?: () => Promise<string | null>,
   *   onProgress?: (event: Record<string, unknown>) => void
   * }} params
   */
  async function startBatch({
    jobId,
    toolId,
    files = [],
    options = {},
    handler,
    settings = {},
    promptForFolder,
    onProgress
  }) {
    if (!handler || typeof handler.processFile !== 'function') {
      throw new Error(`No valid handler registered for tool "${toolId}".`);
    }

    let batchOutputDir = '';
    const writesOutput = options.writesOutput !== false && handler.writesOutput !== false;

    if (writesOutput && settings.outputMode === 'ask' && typeof promptForFolder === 'function') {
      const chosen = await promptForFolder();
      if (!chosen) {
        return { jobId, cancelled: true, results: [] };
      }
      batchOutputDir = chosen;
    }

    const controller = new AbortController();
    activeJobs.set(jobId, controller);

    const results = [];
    const emit = (payload) => {
      if (typeof onProgress === 'function') {
        onProgress({ jobId, toolId, ...payload });
      }
    };

    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];

        if (controller.signal.aborted) {
          emit({
            fileIndex: i,
            filePath: file.path,
            status: 'cancelled',
            progress: 0,
            message: 'Cancelled'
          });
          results.push({ filePath: file.path, status: 'cancelled' });
          continue;
        }

        emit({
          fileIndex: i,
          filePath: file.path,
          status: 'processing',
          progress: 0,
          message: 'Processing...'
        });

        try {
          const outcome = await handler.processFile({
            file,
            options,
            settings,
            batchOutputDir,
            signal: controller.signal,
            helpers: fileHelpers,
            reportProgress: (pct, message) => {
              emit({
                fileIndex: i,
                filePath: file.path,
                status: 'processing',
                progress: Math.max(0, Math.min(100, Math.round(pct))),
                message: message || 'Processing...'
              });
            }
          });

          if (controller.signal.aborted) {
            emit({
              fileIndex: i,
              filePath: file.path,
              status: 'cancelled',
              progress: 0,
              message: 'Cancelled'
            });
            results.push({ filePath: file.path, status: 'cancelled' });
            continue;
          }

          const outputPath = outcome && outcome.outputPath ? outcome.outputPath : '';
          const message = outcome && outcome.message ? outcome.message : 'Completed';

          emit({
            fileIndex: i,
            filePath: file.path,
            status: 'done',
            progress: 100,
            outputPath,
            message
          });

          results.push({
            filePath: file.path,
            status: 'done',
            outputPath,
            message
          });
        } catch (err) {
          if (controller.signal.aborted || (err && err.name === 'AbortError')) {
            emit({
              fileIndex: i,
              filePath: file.path,
              status: 'cancelled',
              progress: 0,
              message: 'Cancelled'
            });
            results.push({ filePath: file.path, status: 'cancelled' });
          } else {
            const errorMessage = err instanceof Error ? err.message : String(err);
            emit({
              fileIndex: i,
              filePath: file.path,
              status: 'error',
              progress: 0,
              message: errorMessage
            });
            results.push({
              filePath: file.path,
              status: 'error',
              message: errorMessage
            });
          }
        }
      }

      return {
        jobId,
        cancelled: controller.signal.aborted,
        results
      };
    } finally {
      activeJobs.delete(jobId);
    }
  }

  /**
   * Cancels an in-flight batch job by ID.
   * @param {string} jobId
   * @returns {boolean}
   */
  function cancelBatch(jobId) {
    const controller = activeJobs.get(jobId);
    if (!controller) return false;
    controller.abort();
    return true;
  }

  return {
    startBatch,
    cancelBatch
  };
}

module.exports = {
  createJobRunner
};
