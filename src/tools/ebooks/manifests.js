export const ALL_EBOOK_EXTENSIONS = ['.epub', '.mobi', '.azw3', '.fb2', '.lrf'];

export const ALL_EBOOK_MANIFEST = {
  id: 'ebook-all',
  name: 'All Ebooks',
  category: 'Ebooks',
  description: 'Convert ebook files (EPUB, MOBI, AZW3, FB2, LRF) for Kindle, Kobo, and other e-readers.',
  icon: 'book',
  acceptedExtensions: ALL_EBOOK_EXTENSIONS
};

export const EBOOK_TOOL_MANIFESTS = [
  {
    id: 'ebook-epub',
    name: 'EPUB',
    category: 'Ebooks',
    description: 'Convert EPUB ebooks to MOBI, AZW3, or PDF.',
    icon: 'book',
    acceptedExtensions: ['.epub']
  },
  {
    id: 'ebook-mobi',
    name: 'MOBI / AZW3',
    category: 'Ebooks',
    description: 'Convert Kindle MOBI and AZW3 ebooks to EPUB or PDF.',
    icon: 'book',
    acceptedExtensions: ['.mobi', '.azw3']
  },
  {
    id: 'ebook-other',
    name: 'Other Ebooks',
    category: 'Ebooks',
    description: 'Convert FB2, LRF, and other ebook formats.',
    icon: 'book',
    acceptedExtensions: ['.fb2', '.lrf']
  }
];
