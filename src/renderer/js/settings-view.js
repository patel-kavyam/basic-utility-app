import { showToast } from './components/toast.js';

const OUTPUT_MODES = [
  {
    value: 'alongside',
    title: 'Alongside source file',
    desc: 'Save output in the same folder as each original file.'
  },
  {
    value: 'folder',
    title: 'Fixed output folder',
    desc: 'Always save converted files into one chosen directory.'
  },
  {
    value: 'ask',
    title: 'Ask every time',
    desc: 'Prompt for an output folder once at the start of each batch.'
  }
];

const THEME_OPTIONS = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' }
];

/**
 * Mounts the Settings view into the given workspace container.
 * @param {HTMLElement} container
 * @param {{
 *   settings: Record<string, unknown>,
 *   onSettingsChange: (nextSettings: Record<string, unknown>) => void
 * }} context
 */
export async function mountSettingsView(container, { settings, onSettingsChange }) {
  let current = { ...settings };
  const appInfo = await window.appApi.getAppInfo();

  const inner = document.createElement('div');
  inner.className = 'workspace-inner';

  // Header
  const header = document.createElement('div');
  header.className = 'tool-header';
  const titleWrap = document.createElement('div');
  const title = document.createElement('h1');
  title.className = 'tool-title';
  title.textContent = 'Settings';
  const subtitle = document.createElement('p');
  subtitle.className = 'tool-subtitle';
  subtitle.textContent = 'Configure appearance, default save behavior, and app preferences.';
  titleWrap.append(title, subtitle);
  header.appendChild(titleWrap);

  // Appearance panel
  const appearancePanel = document.createElement('section');
  appearancePanel.className = 'panel settings-group';

  const appPanelHead = document.createElement('div');
  const appPanelTitle = document.createElement('h2');
  appPanelTitle.className = 'panel-title';
  appPanelTitle.textContent = 'Appearance';
  const appPanelDesc = document.createElement('p');
  appPanelDesc.className = 'panel-desc';
  appPanelDesc.textContent = 'Choose whether Utility Studio follows Windows or uses a fixed theme.';
  appPanelHead.append(appPanelTitle, appPanelDesc);

  const segmented = document.createElement('div');
  segmented.className = 'segmented';
  segmented.setAttribute('role', 'group');
  segmented.setAttribute('aria-label', 'Color theme');

  const themeButtons = new Map();
  for (const opt of THEME_OPTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `segmented-btn${current.theme === opt.value ? ' is-active' : ''}`;
    btn.textContent = opt.label;
    btn.addEventListener('click', async () => {
      current = await window.appApi.updateSettings({ theme: opt.value });
      for (const [val, b] of themeButtons.entries()) {
        b.classList.toggle('is-active', val === current.theme);
      }
      onSettingsChange(current);
    });
    themeButtons.set(opt.value, btn);
    segmented.appendChild(btn);
  }

  appearancePanel.append(appPanelHead, segmented);

  // Output & Saving panel
  const outputPanel = document.createElement('section');
  outputPanel.className = 'panel settings-group';

  const outHead = document.createElement('div');
  const outTitle = document.createElement('h2');
  outTitle.className = 'panel-title';
  outTitle.textContent = 'Output & Saving';
  const outDesc = document.createElement('p');
  outDesc.className = 'panel-desc';
  outDesc.textContent =
    'Existing files are never overwritten; conflicting names automatically receive (1), (2), etc.';
  outHead.append(outTitle, outDesc);

  const radioCards = document.createElement('div');
  radioCards.className = 'radio-cards';

  const folderField = document.createElement('div');
  folderField.className = 'field';
  folderField.hidden = current.outputMode !== 'folder';

  const modeElements = new Map();
  for (const mode of OUTPUT_MODES) {
    const card = document.createElement('label');
    card.className = `radio-card${current.outputMode === mode.value ? ' is-selected' : ''}`;

    const head = document.createElement('div');
    head.className = 'radio-card-head';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'outputMode';
    radio.value = mode.value;
    radio.checked = current.outputMode === mode.value;

    const labelText = document.createElement('span');
    labelText.textContent = mode.title;
    head.append(radio, labelText);

    const desc = document.createElement('span');
    desc.className = 'radio-card-desc';
    desc.textContent = mode.desc;

    card.append(head, desc);

    radio.addEventListener('change', async () => {
      if (!radio.checked) return;
      current = await window.appApi.updateSettings({ outputMode: mode.value });
      for (const [val, el] of modeElements.entries()) {
        el.classList.toggle('is-selected', val === current.outputMode);
      }
      folderField.hidden = current.outputMode !== 'folder';
      onSettingsChange(current);
    });

    modeElements.set(mode.value, card);
    radioCards.appendChild(card);
  }

  // Fixed folder picker row
  const folderLabel = document.createElement('label');
  folderLabel.className = 'field-label';
  folderLabel.textContent = 'Fixed Output Folder';

  const folderRow = document.createElement('div');
  folderRow.className = 'input-row';

  const folderInput = document.createElement('input');
  folderInput.type = 'text';
  folderInput.className = 'input mono';
  folderInput.readOnly = true;
  folderInput.placeholder = 'No folder selected (falls back to source folder)';
  folderInput.value = current.outputFolder || '';

  const browseBtn = document.createElement('button');
  browseBtn.type = 'button';
  browseBtn.className = 'btn';
  browseBtn.textContent = 'Choose Folder...';
  browseBtn.addEventListener('click', async () => {
    const picked = await window.appApi.pickFolder();
    if (!picked) return;
    current = await window.appApi.updateSettings({ outputFolder: picked });
    folderInput.value = current.outputFolder;
    onSettingsChange(current);
    showToast('Default output folder updated', 'success');
  });

  folderRow.append(folderInput, browseBtn);
  folderField.append(folderLabel, folderRow);

  // Suffix field
  const suffixField = document.createElement('div');
  suffixField.className = 'field';

  const suffixLabel = document.createElement('label');
  suffixLabel.className = 'field-label';
  suffixLabel.htmlFor = 'settings-suffix-input';
  suffixLabel.textContent = 'Default Output Filename Suffix';

  const suffixRow = document.createElement('div');
  suffixRow.className = 'input-row';

  const suffixInput = document.createElement('input');
  suffixInput.id = 'settings-suffix-input';
  suffixInput.type = 'text';
  suffixInput.className = 'input mono';
  suffixInput.placeholder = '_converted';
  suffixInput.value = current.outputSuffix ?? '_converted';

  const saveSuffixBtn = document.createElement('button');
  saveSuffixBtn.type = 'button';
  saveSuffixBtn.className = 'btn';
  saveSuffixBtn.textContent = 'Save';
  saveSuffixBtn.addEventListener('click', async () => {
    current = await window.appApi.updateSettings({ outputSuffix: suffixInput.value });
    suffixInput.value = current.outputSuffix;
    onSettingsChange(current);
    showToast('Filename suffix saved', 'success');
  });

  suffixRow.append(suffixInput, saveSuffixBtn);
  suffixField.append(suffixLabel, suffixRow);

  outputPanel.append(outHead, radioCards, folderField, suffixField);

  // App Info panel
  const infoPanel = document.createElement('section');
  infoPanel.className = 'panel settings-group';

  const infoTitle = document.createElement('h2');
  infoTitle.className = 'panel-title';
  infoTitle.textContent = 'Application Info';

  const infoGrid = document.createElement('div');
  infoGrid.className = 'info-list';

  const entries = [
    ['App Version', `${appInfo.name} v${appInfo.version}`],
    ['Runtime', `Electron ${appInfo.electron} • Node ${appInfo.node}`],
    ['Settings File', appInfo.settingsPath]
  ];
  for (const [k, v] of entries) {
    const kEl = document.createElement('div');
    kEl.className = 'info-key';
    kEl.textContent = k;
    const vEl = document.createElement('div');
    vEl.className = 'info-val mono';
    vEl.textContent = v;
    infoGrid.append(kEl, vEl);
  }

  infoPanel.append(infoTitle, infoGrid);

  // Windows Explorer Context Menu panel
  const explorerPanel = document.createElement('section');
  explorerPanel.className = 'panel settings-group';

  const expHead = document.createElement('div');
  const expTitle = document.createElement('h2');
  expTitle.className = 'panel-title';
  expTitle.textContent = 'Windows Explorer Integration';
  const expDesc = document.createElement('p');
  expDesc.className = 'panel-desc';
  expDesc.textContent =
    'Add or remove "Open with Utility Studio" from the Windows File Explorer right-click menu for supported file types.';
  expHead.append(expTitle, expDesc);

  const expActions = document.createElement('div');
  expActions.className = 'input-row';

  const registerBtn = document.createElement('button');
  registerBtn.type = 'button';
  registerBtn.className = 'btn btn-primary';
  registerBtn.textContent = 'Add to Right-Click Menu';
  registerBtn.addEventListener('click', async () => {
    const res = await window.appApi.registerContextMenu();
    if (res?.ok) {
      showToast('Added "Open with Utility Studio" to Windows right-click menu', 'success');
    } else {
      showToast(res?.message || 'Failed to register context menu', 'error');
    }
  });

  const unregisterBtn = document.createElement('button');
  unregisterBtn.type = 'button';
  unregisterBtn.className = 'btn';
  unregisterBtn.textContent = 'Remove from Right-Click Menu';
  unregisterBtn.addEventListener('click', async () => {
    const res = await window.appApi.unregisterContextMenu();
    if (res?.ok) {
      showToast('Removed from Windows right-click menu', 'info');
    } else {
      showToast(res?.message || 'Failed to remove context menu', 'error');
    }
  });

  expActions.append(registerBtn, unregisterBtn);
  explorerPanel.append(expHead, expActions);

  inner.append(header, appearancePanel, outputPanel, explorerPanel, infoPanel);
  container.appendChild(inner);

  return () => {};
}
