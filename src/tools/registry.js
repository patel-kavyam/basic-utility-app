import { homeManifest } from './home/manifest.js';
import { mountHomeTool } from './home/view.js';
import { ALL_IMAGES_MANIFEST, IMAGE_TOOL_MANIFESTS } from './images/manifests.js';
import { mountImageTool } from './images/view.js';
import { ALL_VIDEO_MANIFEST, VIDEO_TOOL_MANIFESTS } from './video/manifests.js';
import { mountVideoTool } from './video/view.js';
import { ALL_AUDIO_MANIFEST, AUDIO_TOOL_MANIFESTS } from './audio/manifests.js';
import { mountAudioTool } from './audio/view.js';
import { ALL_DOC_MANIFEST, DOC_TOOL_MANIFESTS } from './pdf-docs/manifests.js';
import { mountDocTool } from './pdf-docs/view.js';
import { ALL_ARCHIVE_MANIFEST, ARCHIVE_TOOL_MANIFESTS } from './archives/manifests.js';
import { mountArchiveTool } from './archives/view.js';
import { ALL_EBOOK_MANIFEST, EBOOK_TOOL_MANIFESTS } from './ebooks/manifests.js';
import { mountEbookTool } from './ebooks/view.js';
import { sampleToolManifest } from './_template-demo/manifest.js';
import { mountSampleTool } from './_template-demo/view.js';

/**
 * Renderer tool registry.
 * Add each new tool entry here alongside its main-process handler in src/main/tool-loader.js.
 */
export const TOOL_REGISTRY = [
  {
    ...homeManifest,
    mount: mountHomeTool
  },
  {
    ...ALL_IMAGES_MANIFEST,
    isCategoryLanding: true,
    mount: mountImageTool
  },
  ...IMAGE_TOOL_MANIFESTS.map((manifest) => ({
    ...manifest,
    mount: mountImageTool
  })),
  {
    ...ALL_VIDEO_MANIFEST,
    isCategoryLanding: true,
    mount: mountVideoTool
  },
  ...VIDEO_TOOL_MANIFESTS.map((manifest) => ({
    ...manifest,
    mount: mountVideoTool
  })),
  {
    ...ALL_AUDIO_MANIFEST,
    isCategoryLanding: true,
    mount: mountAudioTool
  },
  ...AUDIO_TOOL_MANIFESTS.map((manifest) => ({
    ...manifest,
    mount: mountAudioTool
  })),
  {
    ...ALL_DOC_MANIFEST,
    isCategoryLanding: true,
    mount: mountDocTool
  },
  ...DOC_TOOL_MANIFESTS.map((manifest) => ({
    ...manifest,
    mount: mountDocTool
  })),
  {
    ...ALL_ARCHIVE_MANIFEST,
    isCategoryLanding: true,
    mount: mountArchiveTool
  },
  ...ARCHIVE_TOOL_MANIFESTS.map((manifest) => ({
    ...manifest,
    mount: mountArchiveTool
  })),
  {
    ...ALL_EBOOK_MANIFEST,
    isCategoryLanding: true,
    mount: mountEbookTool
  },
  ...EBOOK_TOOL_MANIFESTS.map((manifest) => ({
    ...manifest,
    mount: mountEbookTool
  })),
  {
    ...sampleToolManifest,
    mount: mountSampleTool
  }
];
