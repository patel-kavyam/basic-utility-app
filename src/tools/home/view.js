import { createDropzone } from '../../renderer/js/components/dropzone.js';
import { showToast } from '../../renderer/js/components/toast.js';
import { IMAGE_TOOL_MANIFESTS } from '../images/manifests.js';
import { VIDEO_TOOL_MANIFESTS } from '../video/manifests.js';
import { AUDIO_TOOL_MANIFESTS } from '../audio/manifests.js';
import { DOC_TOOL_MANIFESTS } from '../pdf-docs/manifests.js';
import { ARCHIVE_TOOL_MANIFESTS } from '../archives/manifests.js';
import { EBOOK_TOOL_MANIFESTS } from '../ebooks/manifests.js';

const ROUTABLE_MANIFESTS = [
  ...IMAGE_TOOL_MANIFESTS,
  ...VIDEO_TOOL_MANIFESTS,
  ...AUDIO_TOOL_MANIFESTS,
  ...DOC_TOOL_MANIFESTS,
  ...EBOOK_TOOL_MANIFESTS,
  ...ARCHIVE_TOOL_MANIFESTS
];

function resolveToolForExtension(ext) {
  const normalized = (ext || '').toLowerCase();
  if (normalized === '.zip') return 'archive-zip';
  if (normalized === '.gz') return 'archive-gz';
  for (const tool of ROUTABLE_MANIFESTS) {
    if (tool.acceptedExtensions.includes(normalized)) {
      return tool.id;
    }
  }
  return null;
}

/**
 * Mounts the Home view that accepts any file and routes to the matching tool.
 * @param {HTMLElement} container
 * @param {{ manifest: Record<string, unknown>, openTool: (toolId: string, opts?: { initialFiles?: Array<Record<string, unknown>> }) => Promise<void> }} context
 */
export function mountHomeTool(container, { manifest, openTool }) {
  const inner = document.createElement('div');
  inner.className = 'workspace-inner';

  const header = document.createElement('div');
  header.className = 'tool-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h1');
  title.className = 'tool-title';
  title.textContent = 'Home';
  const subtitle = document.createElement('p');
  subtitle.className = 'tool-subtitle';
  subtitle.textContent = manifest.description;
  titleWrap.append(title, subtitle);

  const badge = document.createElement('span');
  badge.className = 'tool-badge';
  badge.textContent = 'Auto-Detect';
  header.append(titleWrap, badge);

  const statusPanel = document.createElement('section');
  statusPanel.className = 'panel';
  statusPanel.hidden = true;

  const statusTitle = document.createElement('h2');
  statusTitle.className = 'panel-title';
  statusTitle.textContent = 'Unsupported File';

  const statusDesc = document.createElement('p');
  statusDesc.className = 'panel-desc';
  statusPanel.append(statusTitle, statusDesc);

  const dropzone = createDropzone({
    acceptedExtensions: [],
    label: 'Drop any file or folder here',
    hint: 'Utility Studio will detect the file type and open the right tool automatically',
    onFilesAdded: async (files) => {
      if (!files || files.length === 0) return;

      const matchedByTool = new Map();
      const unsupported = [];

      for (const file of files) {
        const toolId = resolveToolForExtension(file.ext);
        if (toolId) {
          if (!matchedByTool.has(toolId)) matchedByTool.set(toolId, []);
          matchedByTool.get(toolId).push(file);
        } else {
          unsupported.push(file);
        }
      }

      if (matchedByTool.size === 0) {
        const exts = [...new Set(unsupported.map((f) => f.ext || '(no extension)'))].join(', ');
        statusPanel.hidden = false;
        statusDesc.textContent = `Unsupported file type: ${exts}. Supported categories: Images, Video, Audio, PDF & Documents, Archives, and Ebooks.`;
        showToast(`Unsupported file type: ${exts}`, 'error');
        return;
      }

      statusPanel.hidden = true;

      const targetToolId = [...matchedByTool.keys()][0];
      const routedFiles = [...matchedByTool.values()].flat();

      if (unsupported.length > 0) {
        showToast(`Skipped ${unsupported.length} unsupported file(s)`, 'info');
      }

      await openTool(targetToolId, { initialFiles: routedFiles });
    }
  });

  inner.append(header, dropzone.element, statusPanel);
  container.appendChild(inner);

  return () => {};
}
