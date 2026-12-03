export const ALL_AUDIO_EXTENSIONS = [
  '.mp3',
  '.wav',
  '.aac',
  '.flac',
  '.ogg',
  '.m4a',
  '.wma',
  '.aiff',
  '.opus'
];

export const ALL_AUDIO_MANIFEST = {
  id: 'audio-all',
  name: 'All Audio',
  category: 'Audio',
  description: 'Convert any supported audio file (MP3, WAV, AAC, FLAC, OGG, M4A, WMA, AIFF, etc.) to another audio format.',
  icon: 'audio',
  acceptedExtensions: ALL_AUDIO_EXTENSIONS
};

export const AUDIO_TOOL_MANIFESTS = [
  {
    id: 'audio-mp3',
    name: 'MP3',
    category: 'Audio',
    description: 'Convert MP3 audio to WAV, AAC, FLAC, OGG, or M4A.',
    icon: 'audio',
    acceptedExtensions: ['.mp3']
  },
  {
    id: 'audio-wav',
    name: 'WAV',
    category: 'Audio',
    description: 'Convert uncompressed WAV audio to MP3, FLAC, AAC, OGG, or M4A.',
    icon: 'audio',
    acceptedExtensions: ['.wav']
  },
  {
    id: 'audio-aac',
    name: 'AAC / M4A',
    category: 'Audio',
    description: 'Convert AAC and M4A audio files to MP3, WAV, FLAC, or OGG.',
    icon: 'audio',
    acceptedExtensions: ['.aac', '.m4a']
  },
  {
    id: 'audio-flac',
    name: 'FLAC',
    category: 'Audio',
    description: 'Convert lossless FLAC audio to MP3, WAV, AAC, or OGG.',
    icon: 'audio',
    acceptedExtensions: ['.flac']
  },
  {
    id: 'audio-ogg',
    name: 'OGG',
    category: 'Audio',
    description: 'Convert OGG Vorbis audio to MP3, WAV, AAC, or FLAC.',
    icon: 'audio',
    acceptedExtensions: ['.ogg', '.opus']
  },
  {
    id: 'audio-other',
    name: 'Other Audio Types',
    category: 'Audio',
    description: 'Convert WMA, AIFF, and other audio formats.',
    icon: 'audio',
    acceptedExtensions: ['.wma', '.aiff']
  }
];
