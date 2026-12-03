const TOAST_DURATION_MS = 3600;

/**
 * Displays a transient toast notification in the bottom-right corner.
 * @param {string} message
 * @param {'info' | 'success' | 'error'} [type='info']
 */
export function showToast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.role = 'status';

  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(text);

  root.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, TOAST_DURATION_MS);
}
