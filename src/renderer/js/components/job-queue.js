import { getIconSvg } from './icons.js';

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let val = bytes / 1024;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val.toFixed(val >= 10 ? 1 : 2)} ${units[idx]}`;
}

const STATUS_META = {
  queued: { label: 'Queued', cls: 'status-queued', icon: 'file' },
  processing: { label: 'Processing', cls: 'status-processing', icon: 'play' },
  done: { label: 'Done', cls: 'status-done', icon: 'check' },
  error: { label: 'Error', cls: 'status-error', icon: 'alert' },
  cancelled: { label: 'Cancelled', cls: 'status-cancelled', icon: 'stop' }
};

/**
 * Creates a reusable batch queue component with per-file progress, cancel, and Explorer reveal.
 * @param {{
 *   runButtonLabel?: string,
 *   onRun: (files: Array<Record<string, unknown>>) => Promise<void>,
 *   onCancel?: () => Promise<void>
 * }} config
 */
export function createJobQueue({ runButtonLabel = 'Run Batch', onRun, onCancel }) {
  const root = document.createElement('section');
  root.className = 'panel queue-panel';

  const toolbar = document.createElement('div');
  toolbar.className = 'queue-toolbar';

  const summaryEl = document.createElement('div');
  summaryEl.className = 'queue-summary';

  const actionsEl = document.createElement('div');
  actionsEl.className = 'queue-actions';

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'btn btn-sm';
  clearBtn.innerHTML = `${getIconSvg('trash')}<span>Clear</span>`;

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn-sm btn-danger';
  cancelBtn.innerHTML = `${getIconSvg('stop')}<span>Cancel</span>`;
  cancelBtn.hidden = true;

  const runBtn = document.createElement('button');
  runBtn.type = 'button';
  runBtn.className = 'btn btn-primary';
  runBtn.innerHTML = `${getIconSvg('play')}<span>${runButtonLabel}</span>`;

  actionsEl.append(clearBtn, cancelBtn, runBtn);
  toolbar.append(summaryEl, actionsEl);

  const overallBar = document.createElement('div');
  overallBar.className = 'queue-overall-progress';
  const overallFill = document.createElement('div');
  overallFill.className = 'queue-overall-fill';
  overallBar.appendChild(overallFill);

  const listEl = document.createElement('div');
  listEl.className = 'queue-list';

  root.append(toolbar, overallBar, listEl);

  /** @type {Array<{ path: string, name: string, ext: string, size: number, status: string, progress: number, outputPath: string, message: string }>} */
  let items = [];
  let isRunning = false;

  function updateSummary() {
    const total = items.length;
    if (total === 0) {
      summaryEl.textContent = 'No files queued';
      overallFill.style.width = '0%';
      runBtn.disabled = true;
      clearBtn.disabled = true;
      return;
    }

    const doneCount = items.filter((item) => item.status === 'done').length;
    const errCount = items.filter((item) => item.status === 'error').length;
    const totalSize = items.reduce((sum, item) => sum + (item.size || 0), 0);

    const pct = Math.round(
      items.reduce((sum, item) => sum + (item.status === 'done' ? 100 : item.progress || 0), 0) /
        total
    );
    overallFill.style.width = `${pct}%`;

    const parts = [`${total} file${total === 1 ? '' : 's'} (${formatBytes(totalSize)})`];
    if (doneCount > 0) parts.push(`${doneCount} done`);
    if (errCount > 0) parts.push(`${errCount} failed`);
    summaryEl.textContent = parts.join(' • ');

    runBtn.disabled = isRunning || total === 0;
    clearBtn.disabled = isRunning || total === 0;
    cancelBtn.hidden = !isRunning;
  }

  function renderList() {
    listEl.textContent = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'queue-empty';
      empty.textContent = 'Add files above to populate the batch queue.';
      listEl.appendChild(empty);
      updateSummary();
      return;
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      const row = document.createElement('div');
      row.className = 'queue-row';

      const meta = document.createElement('div');
      meta.className = 'queue-file-meta';

      const nameEl = document.createElement('div');
      nameEl.className = 'queue-file-name';
      nameEl.title = item.path;
      nameEl.textContent = item.name;

      const subEl = document.createElement('div');
      subEl.className = 'queue-file-sub';
      subEl.textContent = item.message
        ? `${formatBytes(item.size)} • ${item.message}`
        : `${formatBytes(item.size)} • ${item.path}`;
      subEl.title = item.outputPath || item.message || item.path;

      meta.append(nameEl, subEl);

      if (item.status === 'processing') {
        const bar = document.createElement('div');
        bar.className = 'queue-row-progress';
        const fill = document.createElement('div');
        fill.className = 'queue-row-progress-fill';
        fill.style.width = `${item.progress}%`;
        bar.appendChild(fill);
        meta.appendChild(bar);
      }

      const statusMeta = STATUS_META[item.status] || STATUS_META.queued;
      const badge = document.createElement('span');
      badge.className = `status-badge ${statusMeta.cls}`;
      badge.innerHTML = `${getIconSvg(statusMeta.icon)}<span>${statusMeta.label}</span>`;

      const controls = document.createElement('div');
      controls.className = 'queue-row-controls';

      if (item.outputPath) {
        const revealBtn = document.createElement('button');
        revealBtn.type = 'button';
        revealBtn.className = 'icon-btn';
        revealBtn.title = 'Show in Explorer';
        revealBtn.setAttribute('aria-label', `Show ${item.name} in Explorer`);
        revealBtn.innerHTML = getIconSvg('folderOpen');
        revealBtn.addEventListener('click', () => {
          window.appApi.showInExplorer(item.outputPath);
        });
        controls.appendChild(revealBtn);
      }

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'icon-btn';
      removeBtn.title = 'Remove from queue';
      removeBtn.setAttribute('aria-label', `Remove ${item.name}`);
      removeBtn.disabled = isRunning;
      removeBtn.innerHTML = getIconSvg('x');
      removeBtn.addEventListener('click', () => {
        items.splice(index, 1);
        renderList();
      });
      controls.appendChild(removeBtn);

      row.append(meta, badge, controls);
      listEl.appendChild(row);
    }

    updateSummary();
  }

  function addFiles(newFiles) {
    const existingPaths = new Set(items.map((item) => item.path));
    let addedCount = 0;

    for (const file of newFiles) {
      if (!file || !file.path || existingPaths.has(file.path)) continue;
      existingPaths.add(file.path);
      items.push({
        ...file,
        status: 'queued',
        progress: 0,
        outputPath: '',
        message: ''
      });
      addedCount += 1;
    }

    if (addedCount > 0) {
      renderList();
    }
    return addedCount;
  }

  function setRunning(running) {
    isRunning = running;
    if (running) {
      for (const item of items) {
        item.status = 'queued';
        item.progress = 0;
        item.outputPath = '';
        item.message = '';
      }
    }
    renderList();
  }

  function applyProgress({ fileIndex, filePath, status, progress, outputPath, message }) {
    const target = items[fileIndex]?.path === filePath
      ? items[fileIndex]
      : items.find((item) => item.path === filePath);
    if (!target) return;

    target.status = status;
    target.progress = typeof progress === 'number' ? progress : target.progress;
    if (outputPath) target.outputPath = outputPath;
    if (message !== undefined) target.message = message;
    renderList();
  }

  clearBtn.addEventListener('click', () => {
    if (isRunning) return;
    items = [];
    renderList();
  });

  runBtn.addEventListener('click', async () => {
    if (isRunning || items.length === 0) return;
    await onRun(items.map(({ path, name, ext, size }) => ({ path, name, ext, size })));
  });

  cancelBtn.addEventListener('click', async () => {
    if (!isRunning || typeof onCancel !== 'function') return;
    cancelBtn.disabled = true;
    await onCancel();
    cancelBtn.disabled = false;
  });

  renderList();

  return {
    element: root,
    addFiles,
    setRunning,
    applyProgress,
    getItems: () => [...items]
  };
}
