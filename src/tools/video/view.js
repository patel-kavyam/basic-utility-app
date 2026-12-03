import { mountConverterView } from '../../renderer/js/components/converter-view.js';

const VIDEO_OUTPUT_FORMATS = [
  { value: 'mp4', label: 'MP4 (.mp4)' },
  { value: 'mkv', label: 'MKV (.mkv)' },
  { value: 'webm', label: 'WebM (.webm)' },
  { value: 'mov', label: 'MOV (.mov)' },
  { value: 'avi', label: 'AVI (.avi)' },
  { value: 'gif', label: 'Animated GIF (.gif)' },
  { value: 'mp3', label: 'Extract Audio (MP3)' }
];

export function mountVideoTool(container, { manifest, initialFiles = [] }) {
  return mountConverterView(container, {
    manifest,
    initialFiles,
    badgeText: 'Video',
    runButtonLabel: 'Convert Videos',
    outputFormats: VIDEO_OUTPUT_FORMATS,
    defaultFormat: manifest.id === 'video-mp4' ? 'mkv' : 'mp4',
    extraOption: {
      id: 'preset',
      label: 'Quality Preset',
      options: [
        { value: 'medium', label: 'Balanced (Default)' },
        { value: 'fast', label: 'Fast Encode' },
        { value: 'slow', label: 'High Compression' }
      ]
    }
  });
}
