export const ALL_VIDEO_EXTENSIONS = [
  '.mp4',
  '.mkv',
  '.avi',
  '.mov',
  '.webm',
  '.flv',
  '.wmv',
  '.3gp',
  '.mpeg',
  '.mpg',
  '.m4v'
];

export const ALL_VIDEO_MANIFEST = {
  id: 'video-all',
  name: 'All Video',
  category: 'Video',
  description: 'Convert any supported video file (MP4, MKV, AVI, MOV, WebM, FLV, WMV, etc.) to another video format or GIF.',
  icon: 'video',
  acceptedExtensions: ALL_VIDEO_EXTENSIONS
};

export const VIDEO_TOOL_MANIFESTS = [
  {
    id: 'video-mp4',
    name: 'MP4',
    category: 'Video',
    description: 'Convert MP4 videos to MKV, AVI, MOV, WebM, GIF, or MP3 audio.',
    icon: 'video',
    acceptedExtensions: ['.mp4', '.m4v']
  },
  {
    id: 'video-mkv',
    name: 'MKV',
    category: 'Video',
    description: 'Convert MKV videos to MP4, AVI, MOV, WebM, or GIF.',
    icon: 'video',
    acceptedExtensions: ['.mkv']
  },
  {
    id: 'video-avi',
    name: 'AVI',
    category: 'Video',
    description: 'Convert AVI videos to MP4, MKV, MOV, WebM, or GIF.',
    icon: 'video',
    acceptedExtensions: ['.avi']
  },
  {
    id: 'video-mov',
    name: 'MOV',
    category: 'Video',
    description: 'Convert QuickTime MOV videos to MP4, MKV, WebM, or GIF.',
    icon: 'video',
    acceptedExtensions: ['.mov']
  },
  {
    id: 'video-webm',
    name: 'WebM',
    category: 'Video',
    description: 'Convert WebM videos to MP4, MKV, AVI, MOV, or GIF.',
    icon: 'video',
    acceptedExtensions: ['.webm']
  },
  {
    id: 'video-other',
    name: 'Other Video Types',
    category: 'Video',
    description: 'Convert FLV, WMV, 3GP, MPEG, and other video formats.',
    icon: 'video',
    acceptedExtensions: ['.flv', '.wmv', '.3gp', '.mpeg', '.mpg']
  }
];
