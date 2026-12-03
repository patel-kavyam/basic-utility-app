import { mountConverterView } from '../../renderer/js/components/converter-view.js';

const EBOOK_OUTPUT_FORMATS = [
  { value: 'epub', label: 'EPUB (.epub)' },
  { value: 'mobi', label: 'MOBI (.mobi)' },
  { value: 'azw3', label: 'AZW3 (.azw3)' },
  { value: 'pdf', label: 'PDF (.pdf)' }
];

export function mountEbookTool(container, { manifest, initialFiles = [] }) {
  return mountConverterView(container, {
    manifest,
    initialFiles,
    badgeText: 'Ebooks',
    runButtonLabel: 'Convert Ebooks',
    outputFormats: EBOOK_OUTPUT_FORMATS,
    defaultFormat: manifest.id === 'ebook-epub' ? 'mobi' : 'epub'
  });
}
