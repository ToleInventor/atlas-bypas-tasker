const API_BASE = 'http://localhost:5000';
const ACCOUNT_EMAIL_KEY = 'atlasAccountEmail';
const JWT_KEY = 'jwt';
const JWT_EMAIL_KEY = 'jwtEmail';
const MANUAL_LOGOUT_EMAIL_KEY = 'atlasLoggedOutEmail';
const AUTO_LOGIN_RETRY_KEY = 'atlasAutoLoginRetry';
const REVERIFY_ALARM_NAME = 'atlas-reverify';
const AUTO_LOGIN_RETRY_MS = 5 * 60 * 1000;
const autoLoginRequests = new Map();

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(REVERIFY_ALARM_NAME, { periodInMinutes: 1 });
  verifySession();
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(REVERIFY_ALARM_NAME, { periodInMinutes: 1 });
  verifySession();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === REVERIFY_ALARM_NAME) verifySession();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes[JWT_KEY] || changes[JWT_EMAIL_KEY] || changes[ACCOUNT_EMAIL_KEY]) {
    broadcastSessionState();
  }
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  chrome.tabs.get(tabId, (tab) => {
    if (chrome.runtime.lastError || !tab?.url) return;
    if (!tab.url.startsWith('https://audit.atlascapture.io')) return;
    scrapeActiveTabEmail(tabId);
  });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete') return;
  if (!tab?.url || !tab.url.startsWith('https://audit.atlascapture.io')) return;
  scrapeActiveTabEmail(tabId);
});

chrome.tabs.onRemoved.addListener(() => {
  setTimeout(() => reconcileEmailFromAllTabs(), 500);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'email-detected' && message.email) {
    handleEmailChange(message.email)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => {
        console.warn('[background] email handling failed:', err.message);
        sendResponse({ ok: false });
      });
    return true;
  }
  if (message?.type === 'email-detected-empty') {
    // Missing page text is not evidence that the account changed or logged out.
    sendResponse({ ok: true, ignored: true });
    return true;
  }
  if (message?.type === 'flr-api-request') {
    handleFlrApiRequest(message, sender)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, status: 0, data: { error: err.message || 'Request failed' } }));
    return true;
  }
  if (message?.type === 'request-session-state') {
    getSessionState().then(sendResponse);
    return true;
  }
  if (message?.type === 'force-reverify') {
    verifySession().then(sendResponse);
    return true;
  }
});

async function handleFlrApiRequest(message, sender) {
  if (sender.id !== chrome.runtime.id) {
    return { ok: false, status: 403, data: { error: 'Request not allowed' } };
  }

  const method = String(message.method || 'GET').toUpperCase();
  if (!['GET', 'POST', 'PATCH'].includes(method)) {
    return { ok: false, status: 405, data: { error: 'Method not allowed' } };
  }

  const url = new URL(String(message.path || ''), API_BASE);
  if (url.origin !== new URL(API_BASE).origin || !url.pathname.startsWith('/api/flr/')) {
    return { ok: false, status: 400, data: { error: 'FLR API path not allowed' } };
  }

  const stored = await chrome.storage.local.get([JWT_KEY, JWT_EMAIL_KEY]);
  const jwt = stored[JWT_KEY];
  const email = String(stored[JWT_EMAIL_KEY] || '').trim().toLowerCase();
  if (!jwt || !email) {
    return { ok: false, status: 401, data: { error: 'Sign in to use Full Label Review' } };
  }

  const headers = { Authorization: `Bearer ${jwt}`, 'X-Atlas-Email': email };
  const options = { method, headers };
  if (message.body !== undefined && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(message.body);
  }

  const response = await fetch(url.toString(), options);
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = { error: raw || 'Invalid server response' }; }
  return { ok: response.ok, status: response.status, data };
}

async function scrapeActiveTabEmail(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const el = document.querySelector('[data-sidebar="footer"] span.truncate.text-xs');
        const text = el?.textContent?.trim() || '';
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? text : null;
      }
    });
    const email = results?.[0]?.result;
    if (email) await handleEmailChange(email);
  } catch (err) {
    console.warn('[background] scrape failed:', err.message);
  }
}

async function reconcileEmailFromAllTabs() {
  const tabs = await chrome.tabs.query({ url: 'https://audit.atlascapture.io/*' });
  // Closing the last tab says nothing about whether the stored account should log out.
  for (const tab of tabs) {
    if (tab.id) await scrapeActiveTabEmail(tab.id);
  }
}

async function handleEmailChange(detectedEmail) {
  const normalized = String(detectedEmail || '').trim().toLowerCase();
  if (!normalized) return false;

  const stored = await chrome.storage.local.get([
    ACCOUNT_EMAIL_KEY,
    JWT_KEY,
    JWT_EMAIL_KEY,
    MANUAL_LOGOUT_EMAIL_KEY
  ]);
  const lastEmail = String(stored[ACCOUNT_EMAIL_KEY] || '').trim().toLowerCase();
  const jwtEmail = String(stored[JWT_EMAIL_KEY] || '').trim().toLowerCase();
  const loggedOutEmail = String(stored[MANUAL_LOGOUT_EMAIL_KEY] || '').trim().toLowerCase();

  if (lastEmail !== normalized) {
    await chrome.storage.local.set({ [ACCOUNT_EMAIL_KEY]: normalized });
  }

  if (loggedOutEmail && loggedOutEmail !== normalized) {
    await chrome.storage.local.remove(MANUAL_LOGOUT_EMAIL_KEY);
  }

  if (loggedOutEmail === normalized) {
    broadcastSessionState();
    return false;
  }

  if (stored[JWT_KEY] && jwtEmail === normalized) {
    broadcastSessionState();
    return true;
  }

  if (stored[JWT_KEY] || stored[JWT_EMAIL_KEY]) {
    await chrome.storage.local.remove([JWT_KEY, JWT_EMAIL_KEY]);
  }

  return autoLoginForEmail(normalized);
}

async function autoLoginForEmail(email, { force = false } = {}) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;

  const stored = await chrome.storage.local.get([
    JWT_KEY,
    JWT_EMAIL_KEY,
    ACCOUNT_EMAIL_KEY,
    MANUAL_LOGOUT_EMAIL_KEY,
    AUTO_LOGIN_RETRY_KEY
  ]);
  const jwtEmail = String(stored[JWT_EMAIL_KEY] || '').trim().toLowerCase();
  const loggedOutEmail = String(stored[MANUAL_LOGOUT_EMAIL_KEY] || '').trim().toLowerCase();
  if (loggedOutEmail === normalized) return false;
  if (!force && stored[JWT_KEY] && jwtEmail === normalized) return true;

  const retry = stored[AUTO_LOGIN_RETRY_KEY];
  if (retry?.email === normalized && retry.retryAfter > Date.now()) return false;
  if (autoLoginRequests.has(normalized)) return autoLoginRequests.get(normalized);

  const request = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/issue-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalized })
      });

      if (!res.ok) {
        const details = await res.json().catch(() => ({}));
        console.warn('[background] auto-login was not accepted:', details.error || res.status);
        await chrome.storage.local.set({
          [AUTO_LOGIN_RETRY_KEY]: { email: normalized, retryAfter: Date.now() + AUTO_LOGIN_RETRY_MS }
        });
        return false;
      }

      const data = await res.json().catch(() => ({}));
      const issuedEmail = String(data.email || '').trim().toLowerCase();
      if (!data.token || issuedEmail !== normalized) {
        await chrome.storage.local.set({
          [AUTO_LOGIN_RETRY_KEY]: { email: normalized, retryAfter: Date.now() + AUTO_LOGIN_RETRY_MS }
        });
        return false;
      }

      const latest = await chrome.storage.local.get([ACCOUNT_EMAIL_KEY, MANUAL_LOGOUT_EMAIL_KEY]);
      const latestEmail = String(latest[ACCOUNT_EMAIL_KEY] || '').trim().toLowerCase();
      const latestLoggedOutEmail = String(latest[MANUAL_LOGOUT_EMAIL_KEY] || '').trim().toLowerCase();
      if ((latestEmail && latestEmail !== normalized) || latestLoggedOutEmail === normalized) return false;

      await chrome.storage.local.set({
        [JWT_KEY]: data.token,
        [JWT_EMAIL_KEY]: normalized,
        [ACCOUNT_EMAIL_KEY]: normalized
      });
      await chrome.storage.local.remove(AUTO_LOGIN_RETRY_KEY);
      return true;
    } catch (err) {
      console.warn('[background] auto-login network error:', err.message);
      await chrome.storage.local.set({
        [AUTO_LOGIN_RETRY_KEY]: { email: normalized, retryAfter: Date.now() + AUTO_LOGIN_RETRY_MS }
      });
      return false;
    }
  })();

  autoLoginRequests.set(normalized, request);
  try {
    return await request;
  } finally {
    autoLoginRequests.delete(normalized);
  }
}

async function verifySession() {
  const stored = await chrome.storage.local.get([
    JWT_KEY,
    JWT_EMAIL_KEY,
    ACCOUNT_EMAIL_KEY,
    MANUAL_LOGOUT_EMAIL_KEY
  ]);
  const jwt = stored[JWT_KEY];
  const jwtEmail = String(stored[JWT_EMAIL_KEY] || '').trim().toLowerCase();
  const accountEmail = String(stored[ACCOUNT_EMAIL_KEY] || '').trim().toLowerCase();
  const loggedOutEmail = String(stored[MANUAL_LOGOUT_EMAIL_KEY] || '').trim().toLowerCase();

  if (loggedOutEmail && loggedOutEmail === accountEmail) return;
  if (!jwt || !jwtEmail) {
    if (accountEmail) await autoLoginForEmail(accountEmail);
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/api/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${jwt}`,
        'X-Atlas-Email': jwtEmail
      }
    });

    if (res.status === 401 || res.status === 403) {
      const renewed = await autoLoginForEmail(accountEmail || jwtEmail, { force: true });
      if (!renewed) await chrome.storage.local.remove([JWT_KEY, JWT_EMAIL_KEY]);
      return;
    }

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data?.email && data.email.toLowerCase() !== jwtEmail) {
        const renewed = await autoLoginForEmail(accountEmail || jwtEmail, { force: true });
        if (!renewed) await chrome.storage.local.remove([JWT_KEY, JWT_EMAIL_KEY]);
      }
    }
  } catch (err) {
    // Keep the existing session when verification cannot reach the local backend.
    console.warn('[background] verifySession network error:', err.message);
  }
}

async function getSessionState() {
  const {
    [JWT_KEY]: jwt,
    [JWT_EMAIL_KEY]: jwtEmail,
    [ACCOUNT_EMAIL_KEY]: accountEmail
  } = await chrome.storage.local.get([JWT_KEY, JWT_EMAIL_KEY, ACCOUNT_EMAIL_KEY]);

  return {
    authenticated: Boolean(jwt && jwtEmail),
    jwtEmail: jwtEmail || null,
    accountEmail: accountEmail || null,
    mismatch: Boolean(jwtEmail && accountEmail && jwtEmail.toLowerCase() !== accountEmail.toLowerCase())
  };
}

function broadcastSessionState() {
  getSessionState().then((state) => {
    chrome.runtime.sendMessage({ type: 'session-state-changed', state }).catch(() => {});
    chrome.tabs.query({ url: 'https://audit.atlascapture.io/*' }, (tabs) => {
      tabs.forEach((tab) => {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'session-state-changed', state }).catch(() => {});
        }
      });
    });
  });
}
