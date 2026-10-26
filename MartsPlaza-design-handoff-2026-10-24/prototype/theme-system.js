function tokenContrast(a, b) {
  const lum = (c) => {
    const rgb = c
      .replace('#', '')
      .match(/../g)
      .map((v) => parseInt(v, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return rgb.reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  };
  const x = lum(a),
    y = lum(b);
  return ((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2);
}
function themeFoundations() {
  const roles = [
    ['paper', 'Page background'],
    ['surface', 'Cards & dialogs'],
    ['ink', 'Primary text'],
    ['muted', 'Secondary text'],
    ['line', 'Dividers'],
    ['line-strong', 'Interactive boundary'],
    ['orange', 'Links & accents'],
    ['action-bg', 'Primary button'],
    ['action-text', 'Button text'],
    ['peach', 'Selected / accent surface'],
    ['green', 'Success text'],
    ['green-soft', 'Success surface'],
    ['featured-surface', 'Available-proceeds card'],
    ['featured-text', 'Featured card text'],
    ['chart-line', 'Sales chart line'],
  ];
  return `<section class="card section-gap" id="theme-foundations"><span class="eyebrow">ONE SYSTEM · TWO APPEARANCES</span><h2>Light & dark colour foundations</h2><p style="margin-top:12px">Every screen uses the same semantic roles. Dark mode keeps MartsPlaza’s green/olive surfaces, warm orange actions and yellow-green brand accent. The merchant Overview has no separate palette.</p>${appearanceControls()}<div class="theme-token-grid">${Object.entries(
    themeTokenDefinitions.modes
  )
    .map(
      ([mode, t]) =>
        `<section class="theme-token-mode"><h3>${mode === 'light' ? 'Light' : 'Dark'} theme</h3>${roles.map(([key, label]) => `<div class="theme-token-row"><i style="background:${t[key]}"></i><span>${label}<br><code>--${key}</code></span><code>${t[key]}</code></div>`).join('')}<div class="theme-component-sample" style="background:${t.surface};color:${t.ink};border-color:${t['line-strong']}"><strong>One consistent card</strong><p style="color:${t.muted}">Secondary text uses the shared text token.</p><button style="background:${t['action-bg']};color:${t['action-text']}">Primary action</button></div><div class="theme-contrast-list"><span>Text / surface: ${tokenContrast(t.ink, t.surface)}:1</span><span>Secondary / surface: ${tokenContrast(t.muted, t.surface)}:1</span><span>Action text / fill: ${tokenContrast(t['action-text'], t['action-bg'])}:1</span></div></section>`
    )
    .join(
      ''
    )}</div><p class="caption" style="margin-top:20px">Semantic tokens are defined in design-tokens.json and theme-tokens.css. Pair checks guide implementation; they do not certify every application state.</p></section>`;
}
