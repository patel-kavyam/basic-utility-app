export const ALL_IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.svg',
  '.webp',
  '.avif',
  '.tiff',
  '.tif',
  '.gif',
  '.bmp',
  '.ico',
  '.heic',
  '.heif'
];

export const ALL_IMAGES_MANIFEST = {
  id: 'image-all',
  name: 'All Images',
  category: 'Images',
  description: 'Convert any supported image type (JPG, PNG, SVG, WEBP, AVIF, TIFF, GIF, etc.) to another image format.',
  icon: 'image',
  acceptedExtensions: ALL_IMAGE_EXTENSIONS
};

export const IMAGE_TOOL_MANIFESTS = [
  {
    id: 'image-jpg',
    name: 'JPG',
    category: 'Images',
    description: 'Convert and process JPG / JPEG images.',
    icon: 'image',
    acceptedExtensions: ['.jpg', '.jpeg']
  },
  {
    id: 'image-png',
    name: 'PNG',
    category: 'Images',
    description: 'Convert and process PNG images.',
    icon: 'image',
    acceptedExtensions: ['.png']
  },
  {
    id: 'image-svg',
    name: 'SVG',
    category: 'Images',
    description: 'Convert and process SVG vector images.',
    icon: 'image',
    acceptedExtensions: ['.svg']
  },
  {
    id: 'image-webp',
    name: 'WEBP',
    category: 'Images',
    description: 'Convert and process WebP images.',
    icon: 'image',
    acceptedExtensions: ['.webp']
  },
  {
    id: 'image-other',
    name: 'Other Image Types',
    category: 'Images',
    description: 'Convert and process AVIF, TIFF, GIF, BMP, ICO, and other image formats.',
    icon: 'image',
    acceptedExtensions: ['.avif', '.tiff', '.tif', '.gif', '.bmp', '.ico', '.heic', '.heif']
  }
];
