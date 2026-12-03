export const ALL_ARCHIVE_EXTENSIONS = ['.zip', '.gz', '.rar', '.7z', '.tar'];

export const ALL_ARCHIVE_MANIFEST = {
  id: 'archive-all',
  name: 'All Archives',
  category: 'Archives',
  description: 'Compress files into ZIP/GZIP or extract ZIP and GZIP archives.',
  icon: 'archive',
  acceptedExtensions: []
};

export const ARCHIVE_TOOL_MANIFESTS = [
  {
    id: 'archive-zip',
    name: 'ZIP',
    category: 'Archives',
    description: 'Create or extract .zip archives.',
    icon: 'archive',
    acceptedExtensions: []
  },
  {
    id: 'archive-gz',
    name: 'GZIP (.gz)',
    category: 'Archives',
    description: 'Compress files to .gz or decompress .gz files.',
    icon: 'archive',
    acceptedExtensions: []
  },
  {
    id: 'archive-other',
    name: 'Other Archives',
    category: 'Archives',
    description: 'Handle RAR, 7Z, and TAR archives.',
    icon: 'archive',
    acceptedExtensions: ['.rar', '.7z', '.tar']
  }
];
