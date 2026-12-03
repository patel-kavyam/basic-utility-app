import { mountConverterView } from '../../renderer/js/components/converter-view.js';

const ARCHIVE_OUTPUT_FORMATS = [
  { value: 'zip', label: 'Compress to ZIP (.zip)' },
  { value: 'gz', label: 'Compress to GZIP (.gz)' },
  { value: 'extract', label: 'Extract Archive' }
];

export function mountArchiveTool(container, { manifest, initialFiles = [] }) {
  return mountConverterView(container, {
    manifest,
    initialFiles,
    badgeText: 'Archives',
    runButtonLabel: 'Process Archives',
    outputFormats: ARCHIVE_OUTPUT_FORMATS,
    defaultFormat: manifest.id === 'archive-gz' ? 'gz' : 'zip'
  });
}
