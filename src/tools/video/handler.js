const { spawn } = require('node:child_process');

const VIDEO_TOOL_IDS = [
  'video-all',
  'video-mp4',
  'video-mkv',
  'video-avi',
  'video-mov',
  'video-webm',
  'video-other'
];

function runFfmpeg(args, signal) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { windowsHide: true });
    let stderr = '';

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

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
        reject(new Error('FFmpeg is not installed or not on PATH. Install FFmpeg to convert video files.'));
      } else {
        reject(err);
      }
    });

    proc.on('close', (code) => {
      signal?.removeEventListener('abort', onAbort);
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}: ${stderr.slice(-240).trim()}`));
      }
    });
  });
}

function createVideoHandler(id) {
  return {
    id,
    writesOutput: true,

    async processFile({ file, options = {}, settings, batchOutputDir, signal, reportProgress, helpers }) {
      const targetFormat = String(options.targetFormat || 'mp4').toLowerCase();
      const outputPath = helpers.resolveOutputPath({
        inputPath: file.path,
        newExt: `.${targetFormat}`,
        settings,
        batchOutputDir
      });

      reportProgress(25, `Converting to ${targetFormat.toUpperCase()}...`);
      const args = ['-y', '-i', file.path];
      if (targetFormat === 'mp3') {
        args.push('-vn', '-ab', '192k');
      } else if (options.extra && targetFormat !== 'gif') {
        args.push('-preset', String(options.extra));
      }
      args.push(outputPath);

      await runFfmpeg(args, signal);
      return {
        outputPath,
        message: `Saved ${outputPath}`
      };
    }
  };
}

module.exports = VIDEO_TOOL_IDS.map(createVideoHandler);
