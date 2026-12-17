const API_BASE = 'http://localhost:5000';

let pollTimer = null;
let currentEmail = null;
let currentJwt = null;

document.addEventListener('DOMContentLoaded', () => {
  const loadingView = document.getElementById('loading-view');
  const loggedInView = document.getElementById('logged-in-view');
  const authView = document.getElementById('auth-view');
  const signinBtn = document.getElementById('signin-btn');
  const logoutBtn = document.getElementById('logout-btn');

  chrome.storage.local.get(['jwt', 'jwtEmail'], (result) => {
    loadingView.classList.add('hidden');
    if (result.jwt && result.jwtEmail) {
      currentJwt = result.jwt;
      currentEmail = result.jwtEmail;
      loggedInView.classList.remove('hidden');
      renderLoggedIn(result.jwtEmail);
    } else {
      authView.classList.remove('hidden');
      startEmailDetection();
    }
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (!changes.jwt) return;

    if (changes.jwt.newValue) {
      chrome.storage.local.get(['jwtEmail'], (r) => {
        if (r.jwtEmail) {
          currentJwt = changes.jwt.newValue;
          currentEmail = r.jwtEmail;
          loggedInView.classList.remove('hidden');
          authView.classList.add('hidden');
          renderLoggedIn(r.jwtEmail);
          stopEmailDetection();
        }
      });
    } else {
      currentJwt = null;
      currentEmail = null;
      loggedInView.classList.add('hidden');
      authView.classList.remove('hidden');
      startEmailDetection();
    }
  });

  signinBtn.addEventListener('click', async () => {
    const email = document.getElementById('detected-email').dataset.email;
    if (!email) {
      showError('Could not detect your account email.');
      return;
    }
    await attemptSignIn(email);
  });

  logoutBtn.addEventListener('click', () => {
    clearSession();
  });
});

async function clearSession() {
  const stored = await chrome.storage.local.get(['jwtEmail', 'atlasAccountEmail']);
  const email = String(stored.jwtEmail || stored.atlasAccountEmail || currentEmail || '').trim().toLowerCase();
  if (email) await chrome.storage.local.set({ atlasLoggedOutEmail: email });
  await chrome.storage.local.remove(['jwt', 'jwtEmail']);

  currentJwt = null;
  currentEmail = null;
  document.getElementById('logged-in-view').classList.add('hidden');
  document.getElementById('auth-view').classList.remove('hidden');
  startEmailDetection();
}

function showLoggedIn(email) {
  document.getElementById('auth-view').classList.add('hidden');
  document.getElementById('logged-in-view').classList.remove('hidden');
  renderLoggedIn(email);
  stopEmailDetection();
}

async function attemptSignIn(email) {
  showError('Signing in…');

  try {
    const res = await fetch(`${API_BASE}/api/auth/issue-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    if (res.status === 403) {
      const data = await res.json().catch(() => ({}));
      showError(data.error || 'Your account is pending approval. Contact an admin.');
      return false;
    }
    if (res.status === 400) {
      showError('Invalid email address.');
      return false;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showError(data.error || 'Could not reach the backend. Is it running?');
      return false;
    }

    const data = await res.json();
    if (!data.token || !data.email) {
      showError('Backend did not return a session token.');
      return false;
    }

    const ok = await persistSession(data.token, data.email);
    if (!ok) return false;

    showLoggedIn(email);
    hideError();
    return true;
  } catch (err) {
    console.error('Sign-in failed:', err);
    showError('Could not reach the backend. Is it running?');
    return false;
  }
}

async function persistSession(token, email) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.email !== email) {
      showError('Email mismatch in issued token.');
      return false;
    }
  } catch {
    showError('Received an invalid token from the backend.');
    return false;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  await chrome.storage.local.set({ jwt: token, jwtEmail: normalizedEmail, atlasAccountEmail: normalizedEmail });
  await chrome.storage.local.remove(['atlasLoggedOutEmail', 'atlasAutoLoginRetry']);
  currentJwt = token;
  currentEmail = normalizedEmail;
  return true;
}

function renderLoggedIn(email) {
  const card = document.getElementById('logged-in-view');
  if (!card) return;

  const emailEl = document.getElementById('logged-in-email');
  if (emailEl) emailEl.textContent = email;

  const pill = card.querySelector('.meta-pill');
  if (pill) pill.textContent = 'Approved';

  card.dataset.email = email;
}

function applyDetectedEmail(email, { timedOut = false } = {}) {
  const emailInput = document.getElementById('detected-email');
  const signinBtn = document.getElementById('signin-btn');
  const subtitle = document.getElementById('auth-subtitle');
  if (!emailInput) return;

  if (email === currentEmail && email) return;
  currentEmail = email;

  if (timedOut) {
    emailInput.value = '';
    emailInput.placeholder = 'Detection timed out';
    emailInput.dataset.email = '';
    if (signinBtn) signinBtn.disabled = true;
    if (subtitle) subtitle.textContent = 'Could not detect your account email.';
    showError('Make sure the Atlas Capture app is the active tab and try again.');
    return;
  }

  if (!email) {
    emailInput.value = '';
    emailInput.placeholder = 'No account detected';
    emailInput.dataset.email = '';
    if (signinBtn) signinBtn.disabled = true;
    if (subtitle) subtitle.textContent = 'No Atlas account detected in this tab.';
    showError('Make sure the Atlas Capture app is open in this tab.');
    return;
  }

  emailInput.value = email;
  emailInput.placeholder = '';
  emailInput.dataset.email = email;
  if (signinBtn) signinBtn.disabled = false;
  if (subtitle) subtitle.textContent = 'Click Sign In to continue.';
  hideError();
}

function detectAccountEmail() {
  return Promise.race([
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) return null;

        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            const el = document.querySelector('[data-sidebar="footer"] span.truncate.text-xs');
            const text = el?.textContent?.trim() || '';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? text : null;
          }
        });

        return results?.[0]?.result || null;
      } catch (err) {
        console.warn('Email detection failed:', err);
        return null;
      }
    })(),
    new Promise((resolve) => setTimeout(() => resolve('__timeout__'), 2000))
  ]);
}

async function refreshEmail() {
  if (currentJwt) return;
  const email = await detectAccountEmail();
  applyDetectedEmail(email, { timedOut: email === '__timeout__' });
}

function startEmailDetection() {
  stopEmailDetection();
  currentEmail = null;
  refreshEmail();
  pollTimer = setInterval(refreshEmail, 500);
}

function stopEmailDetection() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function showError(msg) {
  const errorMessage = document.getElementById('error-message');
  const successMessage = document.getElementById('success-message');
  if (!errorMessage) return;
  errorMessage.textContent = msg;
  errorMessage.classList.remove('hidden');
  if (successMessage) successMessage.classList.add('hidden');
}

function hideError() {
  const errorMessage = document.getElementById('error-message');
  if (!errorMessage) return;
  errorMessage.classList.add('hidden');
  errorMessage.textContent = '';
}

function showSuccess(msg) {
  const successMessage = document.getElementById('success-message');
  const errorMessage = document.getElementById('error-message');
  if (!successMessage) return;
  successMessage.textContent = msg;
  successMessage.classList.remove('hidden');
  if (errorMessage) errorMessage.classList.add('hidden');
}

window.addEventListener('pagehide', stopEmailDetection);