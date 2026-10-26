/* Shared theme across every route. Runs in <head> before styles to avoid a light flash. */
function themeChoice() {
  try {
    return localStorage.getItem('martsplaza-appearance') || 'system';
  } catch {
    return 'system';
  }
}
function applyTheme(choice = themeChoice()) {
  const valid = ['light', 'dark', 'system'].includes(choice) ? choice : 'system';
  document.documentElement.dataset.theme =
    valid === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : valid;
  document.documentElement.dataset.appearance = valid;
}
applyTheme();
function appearanceControls() {
  return `<fieldset class="appearance-controls"><legend>Appearance</legend><div>${['light', 'dark', 'system'].map((mode) => `<button type="button" data-action="set-theme" data-theme-value="${mode}" aria-pressed="${themeChoice() === mode}">${mode[0].toUpperCase() + mode.slice(1)}</button>`).join('')}</div><small>Applies across all screens.</small></fieldset>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.dataset.action === 'set-theme') {
    try {
      localStorage.setItem('martsplaza-appearance', b.dataset.themeValue);
    } catch {}
    applyTheme(b.dataset.themeValue);
    document
      .querySelectorAll('[data-action="set-theme"]')
      .forEach((button) =>
        button.setAttribute(
          'aria-pressed',
          String(button.dataset.themeValue === b.dataset.themeValue)
        )
      );
  }
  if (b.dataset.action === 'appearance') modal('Make yourself comfortable', appearanceControls());
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (themeChoice() === 'system') applyTheme();
});
