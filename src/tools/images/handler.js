const fsp = require('node:fs/promises');
const sharp = require('sharp');

const UNIT_MULTIPLIERS = {
  KB: 1024,
  MB: 1024 * 1024,
  GB: 1024 * 1024 * 1024
};

const IMAGE_TOOL_IDS = [
  'image-all',
  'image-jpg',
  'image-png',
  'image-svg',
  'image-webp',
  'image-other'
];

const FORMAT_MAP = {
  jpg: { ext: '.jpg', sharpFormat: 'jpeg' },
  jpeg: { ext: '.jpg', sharpFormat: 'jpeg' },
  png: { ext: '.png', sharpFormat: 'png' },
  webp: { ext: '.webp', sharpFormat: 'webp' },
  avif: { ext: '.avif', sharpFormat: 'avif' },
  tiff: { ext: '.tiff', sharpFormat: 'tiff' },
  gif: { ext: '.gif', sharpFormat: 'gif' }
};

function createImageConverterHandler(id) {
  return {
    id,
    writesOutput: true,

    async processFile({ file, options = {}, settings, batchOutputDir, signal, reportProgress, helpers }) {
      const targetKey = String(options.targetFormat || 'png').toLowerCase();
      const formatSpec = FORMAT_MAP[targetKey];
      if (!formatSpec) {
        throw new Error(`Unsupported target format: ${options.targetFormat}`);
      }

      if (signal?.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }

      const quality = Math.max(10, Math.min(100, Number(options.quality) || 85));

      reportProgress(20, 'Reading image...');
      let pipeline = sharp(file.path, { animated: formatSpec.sharpFormat === 'gif' });

      // Apply percentage resize when converting to JPG or PNG
      if (targetKey === 'jpg' || targetKey === 'jpeg' || targetKey === 'png') {
        if (options.resizeMode === 'percentage') {
          const pct = Math.max(1, Math.min(400, Number(options.resizePercent) || 100));
          if (pct !== 100) {
            const meta = await pipeline.metadata();
            if (meta.width) {
              const targetWidth = Math.max(1, Math.round(meta.width * (pct / 100)));
              pipeline = pipeline.resize({ width: targetWidth, withoutEnlargement: false });
            }
          }
        } else if (options.resizeMode === 'filesize' && Number(options.targetSizeValue) > 0) {
          const multiplier = UNIT_MULTIPLIERS[String(options.targetSizeUnit || 'KB').toUpperCase()] || 1024;
          const targetBytes = Math.max(1024, Math.round(Number(options.targetSizeValue) * multiplier));
          const outputPath = helpers.resolveOutputPath({
            inputPath: file.path,
            newExt: formatSpec.ext,
            settings,
            batchOutputDir
          });

          reportProgress(55, `Compressing to <= ${options.targetSizeValue} ${options.targetSizeUnit || 'KB'}...`);
          const meta = await sharp(file.path).metadata();
          let currentWidth = meta.width || 1000;
          let bestBuffer = null;

          if (formatSpec.sharpFormat === 'jpeg') {
            let low = 1;
            let high = 100;
            while (low <= high) {
              const mid = Math.floor((low + high) / 2);
              const buf = await sharp(file.path)
                .flatten({ background: '#ffffff' })
                .jpeg({ quality: mid, mozjpeg: true })
                .toBuffer();
              if (buf.length <= targetBytes) {
                bestBuffer = buf;
                low = mid + 1;
              } else {
                high = mid - 1;
              }
            }
            while (!bestBuffer && currentWidth > 32) {
              currentWidth = Math.max(32, Math.round(currentWidth * 0.8));
              const buf = await sharp(file.path)
                .resize({ width: currentWidth })
                .flatten({ background: '#ffffff' })
                .jpeg({ quality: 20, mozjpeg: true })
                .toBuffer();
              if (buf.length <= targetBytes || currentWidth <= 32) {
                bestBuffer = buf;
              }
            }
          } else {
            let buf = await sharp(file.path).png({ compressionLevel: 9, palette: true, quality: 80 }).toBuffer();
            while (buf.length > targetBytes && currentWidth > 32) {
              currentWidth = Math.max(32, Math.round(currentWidth * 0.8));
              buf = await sharp(file.path)
                .resize({ width: currentWidth })
                .png({ compressionLevel: 9, palette: true, quality: 60 })
                .toBuffer();
            }
            bestBuffer = buf;
          }

          await fsp.writeFile(outputPath, bestBuffer);
          return {
            outputPath,
            message: `Saved ${outputPath} (${(bestBuffer.length / 1024).toFixed(1)} KB)`
          };
        }
      }

      // Flatten alpha to white when converting to JPEG
      if (formatSpec.sharpFormat === 'jpeg') {
        pipeline = pipeline.flatten({ background: '#ffffff' });
      }

      reportProgress(55, `Converting to ${targetKey.toUpperCase()}...`);
      switch (formatSpec.sharpFormat) {
        case 'jpeg':
          pipeline = pipeline.jpeg({ quality, mozjpeg: true });
          break;
        case 'webp':
          pipeline = pipeline.webp({ quality });
          break;
        case 'avif':
          pipeline = pipeline.avif({ quality });
          break;
        case 'png':
          pipeline = pipeline.png({ compressionLevel: 9 });
          break;
        case 'tiff':
          pipeline = pipeline.tiff();
          break;
        case 'gif':
          pipeline = pipeline.gif();
          break;
      }

      const outputPath = helpers.resolveOutputPath({
        inputPath: file.path,
        newExt: formatSpec.ext,
        settings,
        batchOutputDir
      });

      reportProgress(85, 'Saving converted file...');
      await pipeline.toFile(outputPath);

      return {
        outputPath,
        message: `Saved ${outputPath}`
      };
    }
  };
}

module.exports = IMAGE_TOOL_IDS.map(createImageConverterHandler);
