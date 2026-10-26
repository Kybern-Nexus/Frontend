/* Design-only authentication. No credentials, tokens or real sessions are created. */
let authDraft = {
    email: 'buyer@example.com',
    name: 'Tomi',
    intent: 'buy',
    mode: 'signup',
    expired: false,
  },
  authReturn = 'explore';
const authRoutes = [
  'login',
  'signup',
  'verify-email',
  'forgot-password',
  'reset-password',
  'choose-role',
  'auth-success',
];
function signedIn() {
  return !!state.session;
}
function startAuth(destination = 'explore', screen = 'login') {
  authReturn = authRoutes.includes(destination) ? 'explore' : destination;
  authDraft.intent = destination === 'store-setup' ? 'sell' : 'buy';
  closeModal();
  go(screen);
}
function authPassword(label = 'Password', name = 'password', fresh = false) {
  return `<label class="field">${label}<span class="password-field"><input id="${name}" name="${name}" type="password" autocomplete="${fresh ? 'new-password' : 'current-password'}" required minlength="${fresh ? 8 : 1}" maxlength="128" value="DemoPass123!x"><button type="button" data-action="show-password" data-target="${name}" aria-label="Show ${label.toLowerCase()}">Show</button></span>${fresh ? '<small>Use 8–128 characters with uppercase, lowercase, a number and a special character. Sample password is prefilled for review.</small>' : ''}</label>`;
}
function authScreen() {
  const screen = route[0];
  const titles = {
    login: ['Welcome back.', 'Your finds, conversations and next good deal are waiting.'],
    signup: [
      'Your market. Your people.',
      'One account to shop, talk price and open your own store.',
    ],
    'verify-email': ['Check your email.', 'One small step before your next good find.'],
    'forgot-password': ['Let’s get you back in.', 'We’ll help you reset your password.'],
    'reset-password': ['A fresh start.', 'Choose a new password for your account.'],
    'choose-role': [
      'Make MartsPlaza yours.',
      'Your email is verified. Choose how you’d like to get started.',
    ],
    'auth-success': [
      'You’re right where you belong.',
      'Your account is ready for what comes next.',
    ],
  };
  const [title, subtitle] = titles[screen];
  let body = '';
  if (screen === 'login')
    body = `<form id="auth-login" class="stack"><label class="field">Email address<input name="email" type="email" autocomplete="username" required value="buyer@example.com"></label>${authPassword()}<div class="between"><span class="caption">Buyers and merchants log in here.</span><a class="text-link" href="#forgot-password">Forgot password?</a></div><p id="auth-error" role="alert" class="inline-error"></p><button class="btn full">Log in</button></form><p class="auth-alternative">New here? <a href="#signup">Create an account</a></p><details class="auth-preview-controls"><summary>Preview accounts & states</summary><p>Use buyer@example.com or merchant@example.com with DemoPass123!x. Any other credentials show a sample error. Nothing is sent or stored.</p><button data-action="auth-unverified" class="text-link">Preview unverified account</button><button data-action="auth-unavailable" class="text-link">Preview service unavailable</button></details>`;
  if (screen === 'signup')
    body = `<form id="auth-signup" class="stack"><div class="form-grid"><label class="field">First name<input name="first_name" autocomplete="given-name" required value="Tomi"></label><label class="field">Last name<input name="last_name" autocomplete="family-name" required value="Ade"></label></div><label class="field">Phone number (optional)<input name="phone" type="tel" autocomplete="tel"></label><label class="field">Email address<input name="email" type="email" autocomplete="email" required value="buyer@example.com"></label>${authPassword('Password', 'password', true)}${authPassword('Confirm password', 'confirm-password', true)}<label class="auth-consent"><input name="consent" type="checkbox" required><span>I agree to the <button type="button" class="text-link" data-action="auth-terms">Terms</button> and acknowledge the <button type="button" class="text-link" data-action="auth-privacy">Privacy notice</button>.</span></label><p id="auth-error" class="inline-error" role="alert"></p><button class="btn full">Create account</button></form><p class="auth-alternative">Already part of the market? <a href="#login">Log in</a></p>`;
  if (screen === 'verify-email')
    body = `<div class="auth-status-icon">${icon('check')}</div><h2>Verify your email to continue.</h2><p>We’ve sent a verification link to <strong>${esc(authDraft.email)}</strong>. Open the email and select <strong>Verify my email</strong>. This step applies whether you’re here to shop or open a store.</p><div class="info-box">Your cart and conversations are safe. You can keep browsing while you check your inbox.</div><p id="auth-error" role="alert" class="inline-error"></p><div class="auth-resend">Can’t find the email? Check your spam folder, or <button class="text-link" data-action="auth-resend">Resend verification email</button>.</div><a class="text-link" href="#signup">Use a different email</a><details class="auth-preview-controls" open><summary>Preview email-link journey</summary><p>No email is sent here. This button simulates opening the verification link from your inbox.</p><button class="btn secondary full" data-action="auth-open-verification">Open sample verification link</button><button class="text-link" data-action="auth-expire">Preview expired verification link</button></details>`;
  if (screen === 'forgot-password')
    body = `<form id="auth-forgot" class="stack"><label class="field">Email address<input name="email" type="email" autocomplete="email" required value="buyer@example.com"></label><p>For your privacy, we show the same confirmation whether an account exists or not.</p><button class="btn full">Send reset instructions</button></form><p class="auth-alternative"><a href="#login">Back to log in</a></p>`;
  if (screen === 'reset-password')
    body = authDraft.expired
      ? `<div class="info-box">This reset link has expired or has already been used. Request a new one to continue.</div><a class="btn full" href="#forgot-password">Get a new reset link</a>`
      : `<form id="auth-reset" class="stack">${authPassword('New password', 'new-password', true)}${authPassword('Confirm password', 'confirm-password', true)}<p id="auth-error" role="alert" class="inline-error"></p><button class="btn full">Save new password</button></form><details class="auth-preview-controls"><summary>Preview expired link</summary><button data-action="auth-expire-reset" class="text-link">Mark reset link expired</button></details>`;
  if (screen === 'choose-role')
    body = `<div class="auth-status-icon">${icon('check')}</div><form id="auth-role" class="stack"><fieldset class="auth-intent role-choices"><legend>How will you use MartsPlaza?</legend><label><input type="radio" name="role" value="buyer" required><span><strong>I’m here to shop</strong><small>Discover products, talk price and buy from stores.</small></span></label><label><input type="radio" name="role" value="merchant" required><span><strong>I want to sell</strong><small>Set up your store, list products and reach customers. You can shop too.</small></span></label></fieldset><p class="caption">Choose one to continue. You can open a store later if you start as a buyer.</p><p id="auth-error" role="alert" class="inline-error"></p><button class="btn full">Save role & continue ${icon('arrow')}</button></form>`;
  if (screen === 'auth-success')
    body = `<div class="auth-status-icon">${icon('check')}</div><h2>${authDraft.intent === 'sell' ? 'Let’s make room for your store.' : 'Good finds are calling.'}</h2><p>${authDraft.intent === 'sell' ? 'Next, give your store a name and a place in the marketplace. Identity and bank verification happen separately before payouts.' : 'Your cart, conversations and saved finds are still here. You can open a store whenever you’re ready.'}</p><button class="btn full" data-action="auth-continue">${authDraft.intent === 'sell' ? 'Set up my store' : 'Continue where I left off'} ${icon('arrow')}</button>`;
  return `<main id="main" class="auth-shell"><aside class="auth-story"><span class="eyebrow">YOUR MARKET. YOUR PEOPLE.</span><h2>A good find.<br>A better connection.</h2><p>Discover the things you need and the people who sell them. Your next good deal starts here.</p><div class="auth-story-art"><img src="assets/fan.jpg" alt="Standing fan in a welcoming home"><span>${icon('chat')} A little conversation goes a long way.</span></div><p class="auth-story-note">Shop across stores. Start a conversation. Build a store of your own.</p></aside><section class="auth-panel"><a href="#explore" class="text-link auth-back">← Keep exploring</a><span class="eyebrow">${screen === 'signup' ? 'JOIN MARTSPLAZA' : screen === 'login' ? 'GOOD TO SEE YOU' : 'YOUR MARTSPLAZA ACCOUNT'}</span><h1 tabindex="-1">${title}</h1><p class="auth-subtitle">${subtitle}</p><div class="auth-demo-notice">Interactive preview · Use sample details only. No account is created.</div>${['login', 'signup'].includes(screen) ? googleAuthButton() : ''}${body}<div class="auth-preserved">${icon('bag')} Your browsing progress stays with you.</div></section></main>`;
}
function beginRoleSelection() {
  state.session = { name: 'Tomi', role: null, emailVerified: true, onboardingPending: true };
  persist();
  go('choose-role');
}
function finishAuth(role = 'buyer') {
  state.session = { name: 'Tomi', role, emailVerified: true };
  persist();
  go('auth-success');
}
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!f.id.startsWith('auth-')) return;
  e.preventDefault();
  const d = new FormData(f);
  if (f.id === 'auth-login') {
    const email = String(d.get('email')).trim().toLowerCase();
    if (
      !['buyer@example.com', 'merchant@example.com'].includes(email) ||
      d.get('password') !== 'DemoPass123!x'
    ) {
      f.querySelector('#auth-error').textContent =
        'Email or password is incorrect. Check your details and try again.';
      return;
    }
    if (state.pendingRoleAfterLogin) {
      state.pendingRoleAfterLogin = false;
      beginRoleSelection();
      return;
    }
    authDraft.intent = authReturn === 'store-setup' ? 'sell' : 'buy';
    finishAuth(email.startsWith('merchant') ? 'merchant' : 'buyer');
  }
  if (f.id === 'auth-signup') {
    if (!validSchemaPassword(d.get('password'))) {
      $('#auth-error').textContent =
        'Use 8–128 characters with uppercase, lowercase, a number and a special character.';
      return;
    }
    if (d.get('password') !== d.get('confirm-password')) {
      $('#auth-error').textContent =
        'Your passwords don’t match. Enter the same password in both fields.';
      return;
    }
    authDraft = { email: String(d.get('email')), mode: 'signup', expired: false };
    go('verify-email');
  }
  if (f.id === 'auth-role') {
    if (!state.session?.emailVerified) {
      $('#auth-error').textContent = 'Verify your email before choosing your role.';
      return;
    }
    const role = d.get('role');
    if (!['buyer', 'merchant'].includes(role)) return;
    state.session.role = role;
    state.session.onboardingPending = false;
    authDraft.intent = role === 'merchant' ? 'sell' : 'buy';
    if (role === 'buyer' && authReturn === 'store-setup') authReturn = 'explore';
    persist();
    go('auth-success');
  }
  if (f.id === 'auth-forgot') {
    authDraft.expired = false;
    modal(
      'Check your inbox',
      `<p>If an account matches that email, reset instructions will be sent. Check spam or try again.</p><p class="caption">No email is sent in this preview. Use the button below to inspect the reset screen.</p>`,
      button('Preview reset link', 'auth-open-reset') +
        button('Back to log in', 'auth-back-login', 'secondary')
    );
  }
  if (f.id === 'auth-reset') {
    if (!validSchemaPassword(d.get('new-password'))) {
      $('#auth-error').textContent =
        'Use 8–128 characters with uppercase, lowercase, a number and a special character.';
      return;
    }
    if (d.get('new-password') !== d.get('confirm-password')) {
      $('#auth-error').textContent =
        'Your passwords don’t match. Enter the same password in both fields.';
      return;
    }
    authDraft.expired = true;
    state.session = null;
    persist();
    modal(
      'Password updated',
      `<p>Your password has been updated in this walkthrough. Log in again to continue. No real password was changed or saved.</p>`,
      button('Back to log in', 'auth-back-login')
    );
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'show-password': {
      const input = document.getElementById(b.dataset.target);
      input.type = input.type === 'password' ? 'text' : 'password';
      b.textContent = input.type === 'password' ? 'Show' : 'Hide';
      b.setAttribute('aria-label', (input.type === 'password' ? 'Show' : 'Hide') + ' password');
      break;
    }
    case 'auth-open-verification':
      if (authDraft.expired) {
        $('#auth-error').textContent =
          'This verification link has expired or was already used. Request a new email.';
      } else {
        state.pendingRoleAfterLogin = true;
        persist();
        go('login');
        toast('Email verified. Log in to choose your role.');
      }
      break;
    case 'auth-google':
      modal(
        'Continue with Google',
        `<p>In the live product, Google opens its account chooser and returns you to MartsPlaza. A verified Google email completes email verification; an unverified Google email is rejected. An email matching an existing password account requires signing in to that account.</p><p class="caption">Design preview only. No Google account is accessed.</p>`,
        button('Simulate Google success', 'auth-google-success') +
          button('Simulate existing Google user', 'auth-google-existing', 'secondary') +
          button('Simulate account conflict', 'auth-google-conflict', 'secondary') +
          button('Simulate cancelled sign-in', 'auth-google-cancel', 'secondary')
      );
      break;
    case 'auth-google-success':
      closeModal();
      beginRoleSelection();
      break;
    case 'auth-google-existing':
      closeModal();
      authDraft.intent = 'buy';
      finishAuth('buyer');
      break;
    case 'auth-google-conflict':
      closeModal();
      toast('Sign in to your existing account. Automatic Google account linking is unavailable.');
      go('login');
      break;
    case 'auth-google-cancel':
      closeModal();
      toast('Google sign-in cancelled. You can try again or use email.');
      break;
    case 'auth-continue':
      if (authDraft.intent === 'sell' && state.session?.role === 'buyer') {
        offerMerchantUpgrade();
      } else go(authDraft.intent === 'sell' ? 'store-setup' : authReturn);
      break;
    case 'schema-upgrade-merchant':
      state.session.role = 'merchant';
      persist();
      closeModal();
      go('store-setup');
      break;
    case 'auth-resend':
      authDraft.expired = false;
      $('#auth-error').textContent = '';
      toast('Verification email resent in this walkthrough. No real email was sent.');
      break;
    case 'auth-expire':
      authDraft.expired = true;
      $('#auth-error').textContent =
        'This verification link has expired or was already used. Request a new email to continue.';
      break;
    case 'auth-expire-reset':
      authDraft.expired = true;
      render();
      break;
    case 'auth-open-reset':
      closeModal();
      go('reset-password');
      break;
    case 'auth-back-login':
      closeModal();
      go('login');
      break;
    case 'auth-unverified':
      authDraft.email = 'buyer@example.com';
      authDraft.expired = false;
      go('verify-email');
      break;
    case 'auth-unavailable':
      $('#auth-error').textContent =
        'We can’t log you in right now. Please try again shortly. Your browsing progress is safe.';
      break;
    case 'auth-terms':
    case 'auth-privacy':
      modal(
        b.dataset.action === 'auth-terms' ? 'Terms preview' : 'Privacy notice preview',
        '<p>Final legal text will be supplied before launch. This placeholder is for reviewing the consent interaction.</p>'
      );
      break;
  }
});
// Carry the attempted destination into authentication without clearing guest work.
document.addEventListener(
  'click',
  (e) => {
    const a = e.target.closest('a[href="#store-setup"]');
    if (a && !signedIn()) {
      e.preventDefault();
      startAuth('store-setup', 'signup');
    } else if (a && state.session.role === 'buyer') {
      e.preventDefault();
      offerMerchantUpgrade();
    }
  },
  true
);

function googleAuthButton() {
  return `<button class="google-button" data-action="auth-google"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.2h5.4a4.6 4.6 0 0 1-2 3v2.6h3.4c2-1.8 2.8-4.5 2.8-7.6Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.8-2.5l-3.4-2.6c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H2.9v2.7A10.2 10.2 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.8a6 6 0 0 1 0-3.6V7.5H2.9a10 10 0 0 0 0 9l3.5-2.7Z"/><path fill="#EA4335" d="M12 6.1c1.5 0 2.8.5 3.8 1.5L19 4.5A10 10 0 0 0 2.9 7.5l3.5 2.7A6 6 0 0 1 12 6.1Z"/></svg>Continue with Google</button><div class="auth-or">or continue with email</div>`;
}

function validSchemaPassword(value) {
  return (
    value.length >= 8 &&
    value.length <= 128 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /[0-9]/.test(value) &&
    Array.from(value).some(
      (c) => c.charCodeAt(0) >= 33 && c.charCodeAt(0) <= 126 && !/[A-Za-z0-9]/.test(c)
    )
  );
}

function offerMerchantUpgrade() {
  modal(
    'Add selling to your account',
    `<p>Continue as a merchant to create your store. You can still shop with the same account.</p><p class="caption">Production uses the role-upgrade endpoint and may require you to sign in again. This preview simulates that change.</p>`,
    button('Continue as merchant', 'schema-upgrade-merchant') +
      button('Not now', 'close', 'secondary')
  );
}
