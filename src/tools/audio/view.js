import { mountConverterView } from '../../renderer/js/components/converter-view.js';

const AUDIO_OUTPUT_FORMATS = [
  { value: 'mp3', label: 'MP3 (.mp3)' },
  { value: 'wav', label: 'WAV (.wav)' },
  { value: 'flac', label: 'FLAC (.flac)' },
  { value: 'aac', label: 'AAC (.aac)' },
  { value: 'm4a', label: 'M4A (.m4a)' },
  { value: 'ogg', label: 'OGG (.ogg)' }
];

export function mountAudioTool(container, { manifest, initialFiles = [] }) {
  return mountConverterView(container, {
    manifest,
    initialFiles,
    badgeText: 'Audio',
    runButtonLabel: 'Convert Audio',
    outputFormats: AUDIO_OUTPUT_FORMATS,
    defaultFormat: manifest.id === 'audio-mp3' ? 'wav' : 'mp3',
    extraOption: {
      id: 'bitrate',
      label: 'Bitrate',
      options: [
        { value: '192k', label: '192 kbps (Standard)' },
        { value: '320k', label: '320 kbps (High)' },
        { value: '128k', label: '128 kbps (Compact)' }
      ]
    }
  });
}
