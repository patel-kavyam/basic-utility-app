const { spawn } = require('node:child_process');

const AUDIO_TOOL_IDS = [
  'audio-all',
  'audio-mp3',
  'audio-wav',
  'audio-aac',
  'audio-flac',
  'audio-ogg',
  'audio-other'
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
        reject(new Error('FFmpeg is not installed or not on PATH. Install FFmpeg to convert audio files.'));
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

function createAudioHandler(id) {
  return {
    id,
    writesOutput: true,

    async processFile({ file, options = {}, settings, batchOutputDir, signal, reportProgress, helpers }) {
      const targetFormat = String(options.targetFormat || 'mp3').toLowerCase();
      const outputPath = helpers.resolveOutputPath({
        inputPath: file.path,
        newExt: `.${targetFormat}`,
        settings,
        batchOutputDir
      });

      reportProgress(25, `Converting to ${targetFormat.toUpperCase()}...`);
      const args = ['-y', '-i', file.path];
      if (options.extra && targetFormat !== 'wav' && targetFormat !== 'flac') {
        args.push('-ab', String(options.extra));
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

module.exports = AUDIO_TOOL_IDS.map(createAudioHandler);
