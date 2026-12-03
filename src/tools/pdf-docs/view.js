import { mountConverterView } from '../../renderer/js/components/converter-view.js';

const DOC_OUTPUT_FORMATS = [
  { value: 'pdf', label: 'PDF (.pdf)' },
  { value: 'html', label: 'HTML (.html)' },
  { value: 'txt', label: 'Plain Text (.txt)' },
  { value: 'json', label: 'JSON (.json)' },
  { value: 'csv', label: 'CSV (.csv)' }
];

export function mountDocTool(container, { manifest, initialFiles = [] }) {
  return mountConverterView(container, {
    manifest,
    initialFiles,
    badgeText: 'PDF & Docs',
    runButtonLabel: 'Convert Documents',
    outputFormats: DOC_OUTPUT_FORMATS,
    defaultFormat: manifest.id === 'doc-csv-json' ? 'json' : 'pdf'
  });
}
