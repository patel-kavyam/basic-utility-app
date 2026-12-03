import { getIconSvg } from './icons.js';

/**
 * Creates a reusable drag-and-drop + native Windows file/folder picker dropzone.
 * @param {{
 *   acceptedExtensions?: string[],
 *   label?: string,
 *   hint?: string,
 *   onFilesAdded: (files: Array<{ path: string, name: string, ext: string, size: number, dir: string }>) => void
 * }} config
 */
export function createDropzone({
  acceptedExtensions = [],
  label = 'Drop files or folders here',
  hint = 'Drag items from File Explorer or pick them below',
  onFilesAdded
}) {
  const root = document.createElement('section');
  root.className = 'dropzone';

  const iconEl = document.createElement('div');
  iconEl.className = 'dropzone-icon';
  iconEl.innerHTML = getIconSvg('upload');

  const titleEl = document.createElement('p');
  titleEl.className = 'dropzone-title';
  titleEl.textContent = label;

  const hintEl = document.createElement('p');
  hintEl.className = 'dropzone-hint';
  hintEl.textContent = hint;

  root.append(iconEl, titleEl, hintEl);

  if (acceptedExtensions.length > 0) {
    const chips = document.createElement('div');
    chips.className = 'ext-chips';
    for (const ext of acceptedExtensions) {
      const chip = document.createElement('span');
      chip.className = 'ext-chip';
      chip.textContent = ext.toUpperCase();
      chips.appendChild(chip);
    }
    root.appendChild(chips);
  }

  const actions = document.createElement('div');
  actions.className = 'dropzone-actions';

  const pickFilesBtn = document.createElement('button');
  pickFilesBtn.type = 'button';
  pickFilesBtn.className = 'btn btn-primary';
  pickFilesBtn.innerHTML = `${getIconSvg('file')}<span>Add Files</span>`;

  const pickFolderBtn = document.createElement('button');
  pickFolderBtn.type = 'button';
  pickFolderBtn.className = 'btn';
  pickFolderBtn.innerHTML = `${getIconSvg('folder')}<span>Add Folder</span>`;

  actions.append(pickFilesBtn, pickFolderBtn);
  root.appendChild(actions);

  let dragDepth = 0;

  root.addEventListener('dragenter', (event) => {
    event.preventDefault();
    dragDepth += 1;
    root.classList.add('is-dragover');
  });

  root.addEventListener('dragover', (event) => {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
  });

  root.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) {
      root.classList.remove('is-dragover');
    }
  });

  root.addEventListener('drop', async (event) => {
    event.preventDefault();
    dragDepth = 0;
    root.classList.remove('is-dragover');

    const droppedFiles = [...(event.dataTransfer?.files || [])];
    if (droppedFiles.length === 0) return;

    const rawPaths = droppedFiles
      .map((file) => window.appApi.getPathForFile(file))
      .filter((p) => typeof p === 'string' && p.length > 0);

    if (rawPaths.length === 0) return;
    const expanded = await window.appApi.expandPaths(rawPaths, acceptedExtensions);
    onFilesAdded(expanded);
  });

  pickFilesBtn.addEventListener('click', async () => {
    const picked = await window.appApi.pickFiles({ allowedExtensions: acceptedExtensions });
    if (picked && picked.length > 0) {
      onFilesAdded(picked);
    }
  });

  pickFolderBtn.addEventListener('click', async () => {
    const folderPath = await window.appApi.pickFolder();
    if (!folderPath) return;
    const expanded = await window.appApi.expandPaths([folderPath], acceptedExtensions);
    onFilesAdded(expanded);
  });

  return {
    element: root
  };
}
