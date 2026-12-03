import { createDropzone } from './dropzone.js';
import { createJobQueue } from './job-queue.js';
import { showToast } from './toast.js';

/**
 * Reusable converter view builder for any category tool.
 * @param {HTMLElement} container
 * @param {{
 *   manifest: Record<string, unknown>,
 *   initialFiles?: Array<Record<string, unknown>>,
 *   badgeText: string,
 *   runButtonLabel: string,
 *   outputFormats: Array<{ value: string, label: string }>,
 *   defaultFormat?: string,
 *   extraOption?: { id: string, label: string, options: Array<{ value: string, label: string }> }
 * }} config
 */
export function mountConverterView(
  container,
  {
    manifest,
    initialFiles = [],
    badgeText,
    runButtonLabel,
    outputFormats,
    defaultFormat,
    extraOption
  }
) {
  const inner = document.createElement('div');
  inner.className = 'workspace-inner';

  const header = document.createElement('div');
  header.className = 'tool-header';

  const titleWrap = document.createElement('div');
  const title = document.createElement('h1');
  title.className = 'tool-title';
  title.textContent = manifest.name;
  const subtitle = document.createElement('p');
  subtitle.className = 'tool-subtitle';
  subtitle.textContent = manifest.description;
  titleWrap.append(title, subtitle);

  const badge = document.createElement('span');
  badge.className = 'tool-badge';
  badge.textContent = badgeText;

  header.append(titleWrap, badge);

  // Options Panel
  const optionsPanel = document.createElement('section');
  optionsPanel.className = 'panel';

  const panelHead = document.createElement('div');
  panelHead.className = 'panel-header';
  const panelTitle = document.createElement('h2');
  panelTitle.className = 'panel-title';
  panelTitle.textContent = 'Conversion Options';
  panelHead.appendChild(panelTitle);

  const formGrid = document.createElement('div');
  formGrid.className = 'form-grid';

  const formatField = document.createElement('div');
  formatField.className = 'field';
  const formatLabel = document.createElement('label');
  formatLabel.className = 'field-label';
  formatLabel.htmlFor = `${manifest.id}-target-format`;
  formatLabel.textContent = 'Convert To';

  const formatSelect = document.createElement('select');
  formatSelect.id = `${manifest.id}-target-format`;
  formatSelect.className = 'select';

  for (const fmt of outputFormats) {
    const opt = document.createElement('option');
    opt.value = fmt.value;
    opt.textContent = fmt.label;
    if (fmt.value === defaultFormat) opt.selected = true;
    formatSelect.appendChild(opt);
  }
  formatField.append(formatLabel, formatSelect);
  formGrid.appendChild(formatField);

  let extraSelect = null;
  if (extraOption) {
    const extraField = document.createElement('div');
    extraField.className = 'field';
    const extraLabel = document.createElement('label');
    extraLabel.className = 'field-label';
    extraLabel.htmlFor = `${manifest.id}-${extraOption.id}`;
    extraLabel.textContent = extraOption.label;

    extraSelect = document.createElement('select');
    extraSelect.id = `${manifest.id}-${extraOption.id}`;
    extraSelect.className = 'select';
    for (const optItem of extraOption.options) {
      const opt = document.createElement('option');
      opt.value = optItem.value;
      opt.textContent = optItem.label;
      extraSelect.appendChild(opt);
    }
    extraField.append(extraLabel, extraSelect);
    formGrid.appendChild(extraField);
  }

  optionsPanel.append(panelHead, formGrid);

  let currentJobId = null;

  const queue = createJobQueue({
    runButtonLabel,
    onRun: async (files) => {
      currentJobId = `job-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      queue.setRunning(true);

      try {
        const result = await window.appApi.startJob({
          jobId: currentJobId,
          toolId: manifest.id,
          files,
          options: {
            targetFormat: formatSelect.value,
            extra: extraSelect ? extraSelect.value : undefined,
            writesOutput: true
          }
        });

        if (result?.cancelled) {
          showToast('Batch cancelled', 'info');
        } else {
          const doneCount = result?.results?.filter((r) => r.status === 'done').length || 0;
          const errCount = result?.results?.filter((r) => r.status === 'error').length || 0;
          if (errCount > 0) {
            showToast(`Converted ${doneCount} file(s), ${errCount} failed`, 'error');
          } else {
            showToast(`Converted ${doneCount} file(s) to ${formatSelect.value.toUpperCase()}`, 'success');
          }
        }
      } catch (err) {
        showToast(err?.message || 'Conversion failed', 'error');
      } finally {
        currentJobId = null;
        queue.setRunning(false);
      }
    },
    onCancel: async () => {
      if (currentJobId) {
        await window.appApi.cancelJob(currentJobId);
      }
    }
  });

  const dropzone = createDropzone({
    acceptedExtensions: manifest.acceptedExtensions,
    label: `Drop ${manifest.name} files or folders here`,
    hint: 'Drag items from File Explorer or pick them below',
    onFilesAdded: (files) => {
      const added = queue.addFiles(files);
      if (added > 0) {
        showToast(`Added ${added} file${added === 1 ? '' : 's'} to queue`, 'info');
      } else {
        showToast('No new matching files to add', 'info');
      }
    }
  });

  const unsubscribe = window.appApi.onJobProgress((event) => {
    if (!currentJobId || event.jobId !== currentJobId) return;
    queue.applyProgress(event);
  });

  inner.append(header, optionsPanel, dropzone.element, queue.element);
  container.appendChild(inner);

  if (Array.isArray(initialFiles) && initialFiles.length > 0) {
    queue.addFiles(initialFiles);
  }

  return () => {
    unsubscribe();
  };
}
