import { createDropzone } from '../../renderer/js/components/dropzone.js';
import { createJobQueue } from '../../renderer/js/components/job-queue.js';
import { showToast } from '../../renderer/js/components/toast.js';

const OUTPUT_FORMATS = [
  { value: 'png', label: 'PNG (.png)', lossy: false },
  { value: 'jpg', label: 'JPG (.jpg)', lossy: true },
  { value: 'webp', label: 'WEBP (.webp)', lossy: true },
  { value: 'avif', label: 'AVIF (.avif)', lossy: true },
  { value: 'tiff', label: 'TIFF (.tiff)', lossy: false },
  { value: 'gif', label: 'GIF (.gif)', lossy: false }
];

function getDefaultTargetFormat(toolId) {
  if (toolId === 'image-png') return 'jpg';
  return 'png';
}

/**
 * Mounts an Image converter view into the workspace container.
 * @param {HTMLElement} container
 * @param {{ manifest: Record<string, unknown>, initialFiles?: Array<Record<string, unknown>> }} context
 */
export function mountImageTool(container, { manifest, initialFiles = [] }) {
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
  badge.textContent = 'Images';

  header.append(titleWrap, badge);

  // Conversion Options Panel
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

  // Target Format
  const formatField = document.createElement('div');
  formatField.className = 'field';
  const formatLabel = document.createElement('label');
  formatLabel.className = 'field-label';
  formatLabel.htmlFor = 'img-target-format';
  formatLabel.textContent = 'Convert To';

  const formatSelect = document.createElement('select');
  formatSelect.id = 'img-target-format';
  formatSelect.className = 'select';

  const defaultFormat = getDefaultTargetFormat(manifest.id);
  for (const fmt of OUTPUT_FORMATS) {
    const opt = document.createElement('option');
    opt.value = fmt.value;
    opt.textContent = fmt.label;
    if (fmt.value === defaultFormat) opt.selected = true;
    formatSelect.appendChild(opt);
  }
  formatField.append(formatLabel, formatSelect);

  // Quality Slider
  const qualityField = document.createElement('div');
  qualityField.className = 'field';
  const qualityLabel = document.createElement('label');
  qualityLabel.className = 'field-label';
  qualityLabel.htmlFor = 'img-quality-range';

  const qualityRange = document.createElement('input');
  qualityRange.id = 'img-quality-range';
  qualityRange.type = 'range';
  qualityRange.min = '10';
  qualityRange.max = '100';
  qualityRange.step = '5';
  qualityRange.value = '85';

  function syncQualityUI() {
    const selected = OUTPUT_FORMATS.find((f) => f.value === formatSelect.value);
    const isLossy = selected ? selected.lossy : true;
    qualityRange.disabled = !isLossy;
    qualityLabel.textContent = isLossy
      ? `Quality: ${qualityRange.value}%`
      : 'Quality: Lossless / N/A';
  }

  formatSelect.addEventListener('change', syncQualityUI);
  qualityRange.addEventListener('input', syncQualityUI);
  syncQualityUI();

  qualityField.append(qualityLabel, qualityRange);
  formGrid.append(formatField, qualityField);

  // Resize Options (only shown for JPG / PNG)
  const resizeModeField = document.createElement('div');
  resizeModeField.className = 'field';
  const resizeModeLabel = document.createElement('label');
  resizeModeLabel.className = 'field-label';
  resizeModeLabel.htmlFor = 'img-resize-mode';
  resizeModeLabel.textContent = 'Output Size';

  const resizeModeSelect = document.createElement('select');
  resizeModeSelect.id = 'img-resize-mode';
  resizeModeSelect.className = 'select';
  for (const [val, text] of [
    ['none', 'Original Size'],
    ['percentage', 'By Percentage (%)'],
    ['filesize', 'By File Size (KB / MB / GB)']
  ]) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = text;
    resizeModeSelect.appendChild(opt);
  }
  resizeModeField.append(resizeModeLabel, resizeModeSelect);

  const resizeValueField = document.createElement('div');
  resizeValueField.className = 'field';
  const resizeValueLabel = document.createElement('label');
  resizeValueLabel.className = 'field-label';
  resizeValueLabel.textContent = 'Scale / Target Size';

  const percentInput = document.createElement('input');
  percentInput.type = 'number';
  percentInput.className = 'input';
  percentInput.min = '1';
  percentInput.max = '400';
  percentInput.value = '100';
  percentInput.placeholder = 'Percentage (e.g. 50)';

  const sizeRow = document.createElement('div');
  sizeRow.className = 'input-row';
  const sizeValueInput = document.createElement('input');
  sizeValueInput.type = 'number';
  sizeValueInput.className = 'input';
  sizeValueInput.min = '1';
  sizeValueInput.step = 'any';
  sizeValueInput.value = '500';
  sizeValueInput.placeholder = 'Target size';

  const sizeUnitSelect = document.createElement('select');
  sizeUnitSelect.className = 'select';
  sizeUnitSelect.style.width = '90px';
  for (const unit of ['KB', 'MB', 'GB']) {
    const opt = document.createElement('option');
    opt.value = unit;
    opt.textContent = unit;
    sizeUnitSelect.appendChild(opt);
  }
  sizeRow.append(sizeValueInput, sizeUnitSelect);

  resizeValueField.append(resizeValueLabel, percentInput, sizeRow);
  formGrid.append(resizeModeField, resizeValueField);

  function syncResizeUI() {
    const isJpgOrPng = formatSelect.value === 'jpg' || formatSelect.value === 'png';
    resizeModeField.hidden = !isJpgOrPng;
    const mode = resizeModeSelect.value;
    resizeValueField.hidden = !isJpgOrPng || mode === 'none';
    percentInput.hidden = mode !== 'percentage';
    sizeRow.hidden = mode !== 'filesize';
    resizeValueLabel.textContent = mode === 'percentage' ? 'Scale (%)' : 'Max Target File Size';
  }

  formatSelect.addEventListener('change', () => {
    syncQualityUI();
    syncResizeUI();
  });
  resizeModeSelect.addEventListener('change', syncResizeUI);
  syncResizeUI();

  optionsPanel.append(panelHead, formGrid);

  let currentJobId = null;

  const queue = createJobQueue({
    runButtonLabel: 'Convert Images',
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
            quality: Number(qualityRange.value),
            resizeMode: resizeModeSelect.value,
            resizePercent: Number(percentInput.value) || 100,
            targetSizeValue: Number(sizeValueInput.value) || 0,
            targetSizeUnit: sizeUnitSelect.value,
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
            showToast(`Converted ${doneCount} image(s) to ${formatSelect.value.toUpperCase()}`, 'success');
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
