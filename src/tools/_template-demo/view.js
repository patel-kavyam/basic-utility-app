import { createDropzone } from '../../renderer/js/components/dropzone.js';
import { createJobQueue } from '../../renderer/js/components/job-queue.js';
import { showToast } from '../../renderer/js/components/toast.js';

/**
 * Mounts the Sample Tool UI into the workspace container.
 * @param {HTMLElement} container
 * @param {{ manifest: Record<string, unknown>, getSettings: () => Record<string, unknown> }} context
 */
export function mountSampleTool(container, { manifest }) {
  const inner = document.createElement('div');
  inner.className = 'workspace-inner';

  // Tool Header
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
  badge.textContent = 'Template';

  header.append(titleWrap, badge);

  // Options Panel
  const optionsPanel = document.createElement('section');
  optionsPanel.className = 'panel';

  const panelHead = document.createElement('div');
  panelHead.className = 'panel-header';
  const panelTitle = document.createElement('h2');
  panelTitle.className = 'panel-title';
  panelTitle.textContent = 'Sample Options';
  panelHead.appendChild(panelTitle);

  const formGrid = document.createElement('div');
  formGrid.className = 'form-grid';

  const modeField = document.createElement('div');
  modeField.className = 'field';
  const modeLabel = document.createElement('label');
  modeLabel.className = 'field-label';
  modeLabel.htmlFor = 'sample-mode-select';
  modeLabel.textContent = 'Action Mode';

  const modeSelect = document.createElement('select');
  modeSelect.id = 'sample-mode-select';
  modeSelect.className = 'select';

  const optCopy = document.createElement('option');
  optCopy.value = 'copy';
  optCopy.textContent = 'Safe Copy with Output Settings';

  const optDry = document.createElement('option');
  optDry.value = 'dry-run';
  optDry.textContent = 'Dry Run (Inspect Only — No Files Written)';

  modeSelect.append(optCopy, optDry);
  modeField.append(modeLabel, modeSelect);

  const delayField = document.createElement('div');
  delayField.className = 'field';
  const delayLabel = document.createElement('span');
  delayLabel.className = 'field-label';
  delayLabel.textContent = 'Queue Testing';

  const delayCheckRow = document.createElement('label');
  delayCheckRow.className = 'checkbox-row';
  const delayCheckbox = document.createElement('input');
  delayCheckbox.type = 'checkbox';
  delayCheckbox.checked = true;
  const delayText = document.createElement('span');
  delayText.textContent = 'Simulate step delay (test progress & cancel)';
  delayCheckRow.append(delayCheckbox, delayText);
  delayField.append(delayLabel, delayCheckRow);

  formGrid.append(modeField, delayField);
  optionsPanel.append(panelHead, formGrid);

  let currentJobId = null;

  const queue = createJobQueue({
    runButtonLabel: 'Run Sample Batch',
    onRun: async (files) => {
      currentJobId = `job-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      queue.setRunning(true);

      const mode = modeSelect.value;
      const simulateDelay = delayCheckbox.checked;

      try {
        const result = await window.appApi.startJob({
          jobId: currentJobId,
          toolId: manifest.id,
          files,
          options: {
            mode,
            simulateDelay,
            writesOutput: mode === 'copy'
          }
        });

        if (result?.cancelled) {
          showToast('Batch cancelled', 'info');
        } else {
          const doneCount = result?.results?.filter((r) => r.status === 'done').length || 0;
          showToast(`Finished processing ${doneCount} file(s)`, 'success');
        }
      } catch (err) {
        showToast(err?.message || 'Batch failed', 'error');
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
    label: 'Drop any files or folders here',
    hint: 'Use this template to test drag-and-drop, queue progress, and output rules',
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

  return () => {
    unsubscribe();
  };
}
