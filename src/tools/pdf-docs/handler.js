const fsp = require('node:fs/promises');
const path = require('node:path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const DOC_TOOL_IDS = [
  'doc-all',
  'doc-pdf',
  'doc-text',
  'doc-html',
  'doc-csv-json',
  'doc-office'
];

function csvToJson(csvText) {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return '[]';
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const vals = line.split(',');
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (vals[idx] ?? '').trim();
    });
    return obj;
  });
  return JSON.stringify(rows, null, 2);
}

function jsonToCsv(jsonText) {
  const data = JSON.parse(jsonText);
  if (!Array.isArray(data) || data.length === 0) return '';
  const headers = [...new Set(data.flatMap((row) => Object.keys(row || {})))];
  const lines = [headers.join(',')];
  for (const row of data) {
    lines.push(headers.map((h) => String(row?.[h] ?? '').replace(/,/g, ' ')).join(','));
  }
  return lines.join('\n');
}

async function textToPdfBuffer(text) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 11;
  const lineHeight = 15;
  const margin = 48;

  let page = pdfDoc.addPage();
  let { width, height } = page.getSize();
  let y = height - margin;

  const lines = text.split(/\r?\n/);
  for (const rawLine of lines) {
    const wrapped = rawLine.match(/.{1,85}/g) || [''];
    for (const chunk of wrapped) {
      if (y < margin) {
        page = pdfDoc.addPage();
        ({ width, height } = page.getSize());
        y = height - margin;
      }
      page.drawText(chunk, { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
      y -= lineHeight;
    }
  }
  return pdfDoc.save();
}

function createDocHandler(id) {
  return {
    id,
    writesOutput: true,

    async processFile({ file, options = {}, settings, batchOutputDir, reportProgress, helpers }) {
      const ext = path.extname(file.path).toLowerCase();
      const targetFormat = String(options.targetFormat || 'pdf').toLowerCase();

      if (ext === '.docx' || ext === '.xlsx' || ext === '.pptx') {
        throw new Error(`Office format (${ext}) conversion requires LibreOffice (soffice) installed.`);
      }

      const outputPath = helpers.resolveOutputPath({
        inputPath: file.path,
        newExt: `.${targetFormat}`,
        settings,
        batchOutputDir
      });

      reportProgress(30, 'Reading document...');

      if (ext === '.pdf' && targetFormat === 'pdf') {
        const bytes = await fsp.readFile(file.path);
        const pdfDoc = await PDFDocument.load(bytes);
        const saved = await pdfDoc.save();
        await fsp.writeFile(outputPath, saved);
        return { outputPath, message: `Saved ${outputPath}` };
      }

      const rawText = await fsp.readFile(file.path, 'utf8');
      reportProgress(65, `Converting to ${targetFormat.toUpperCase()}...`);

      if (targetFormat === 'pdf') {
        const pdfBytes = await textToPdfBuffer(rawText);
        await fsp.writeFile(outputPath, pdfBytes);
      } else if (targetFormat === 'html') {
        const escaped = rawText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${path.basename(file.path)}</title></head><body><pre>${escaped}</pre></body></html>`;
        await fsp.writeFile(outputPath, html, 'utf8');
      } else if (targetFormat === 'json' && ext === '.csv') {
        await fsp.writeFile(outputPath, csvToJson(rawText), 'utf8');
      } else if (targetFormat === 'csv' && ext === '.json') {
        await fsp.writeFile(outputPath, jsonToCsv(rawText), 'utf8');
      } else {
        await fsp.writeFile(outputPath, rawText, 'utf8');
      }

      return { outputPath, message: `Saved ${outputPath}` };
    }
  };
}

module.exports = DOC_TOOL_IDS.map(createDocHandler);
