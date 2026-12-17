const NEW_NAV_ITEMS = ['Skill Check', 'Payments', 'Full Label Review'];

const NATIVE_PROTECTED_TABS = new Set(['payments']);

let activeCustomTabLabel = null;
let isInitialized = false;
let observer = null;
let reconcileFrame = 0;
let navigationMenuCache = null;
let lastSessionAuthenticated = null;

const ROUTE_CONTENT = {
  'flr-practice': () => `
    <main data-app-main="true" class="bg-muted/30 flex min-h-svh min-w-0 flex-1 flex-col">
      <header class="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b px-6 backdrop-blur">
        <button data-slot="button" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-[0.98] hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 size-9 h-7 w-7 -ml-2" data-sidebar="trigger">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-panel-left">
            <rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M9 3v18"></path>
          </svg>
          <span class="sr-only">Toggle Sidebar</span>
        </button>
        <div class="flex-1"></div>
        <button data-slot="sheet-trigger" class="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-[0.98] hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 size-9 h-8 w-8" title="Past announcements" type="button" aria-haspopup="dialog" aria-expanded="false" data-state="closed">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-bell h-4 w-4">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
          </svg>
        </button>
      </header>
      <div class="flex flex-1 flex-col gap-6 p-6">
        <!--$--><!--/$-->
        <section class="space-y-4">
          <header class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <h1 class="text-xl font-semibold tracking-tight text-zinc-900">Skill Check</h1>
              <span class="inline-flex h-5 items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600">Unpaid</span>
            </div>
            <div class="flex items-center gap-2"></div>
          </header>
          <section aria-label="Test result" class="rounded-xl border border-zinc-200 bg-white px-6 py-10 text-center">
            <div aria-hidden="true" class="mx-auto mb-2.5 flex size-10 items-center justify-center rounded-full bg-emerald-50 text-lg text-emerald-800">✓</div>
            <h2 class="text-base font-semibold text-zinc-900">You passed</h2>
            <div class="mt-5 flex justify-center">
              <a data-slot="button" class="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-[0.98] bg-primary text-primary-foreground shadow-[var(--shadow-sm)] hover:bg-primary/90 hover:shadow-[var(--shadow-card)] hover:-translate-y-px h-8 rounded-lg gap-1.5 px-3 has-[>svg]:px-2.5" href="/full-label-review">Start Full Label Review →</a>
            </div>
          </section>
        </section>
      </div>
    </main>
  `,
  'full-label-review': () => `
    <section class="atlas-flr-section">
      <div id="atlas-flr-root" aria-live="polite"></div>
    </section>
  `
};

let lastReportedAccountEmail = null;

function reportAccountEmailToBackground() {
  const footer = document.querySelector('[data-sidebar="footer"]');
  const emailEl = footer?.querySelector('span.truncate.text-xs');
  const text = emailEl?.textContent?.trim() || '';
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
  const currentEmail = valid ? text : '';
  if (currentEmail === lastReportedAccountEmail) return;
  lastReportedAccountEmail = currentEmail;

  if (valid) {
    chrome.runtime.sendMessage({ type: 'email-detected', email: text }).catch(() => {});
  } else {
    chrome.runtime.sendMessage({ type: 'email-detected-empty' }).catch(() => {});
  }
}

reportAccountEmailToBackground();
setInterval(reportAccountEmailToBackground, 5000);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'session-state-changed') {
    const authenticated = message.state?.authenticated;
    const wasAuthenticated = lastSessionAuthenticated;
    lastSessionAuthenticated = authenticated;

    if (wasAuthenticated === true && authenticated === false) {
      window.location.reload();
    }

    sendResponse({ ok: true });
  }
  return true;
});

chrome.storage.local.get(['jwt'], (result) => {
  if (result.jwt) initExtension();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local' || !changes.jwt) return;

  const hadJwt = Boolean(changes.jwt.oldValue);
  const hasJwt = Boolean(changes.jwt.newValue);

  if (hasJwt && !hadJwt) {
    initExtension();
    return;
  }

  if (!hasJwt && hadJwt) {
    window.location.reload();
  }
});

function initExtension() {
  if (isInitialized) return;
  isInitialized = true;

  appendNewNavTabs();
  syncActiveTabWithUrl();

  observer = new MutationObserver(() => {
    const currentPath = window.location.pathname
      .replace(/^\/+|\/+$/g, '')
      .replace(/_/g, '-')
      .toLowerCase();
    if (currentPath === 'flr-practice') replaceSkillCheckContent();

    if (reconcileFrame) cancelAnimationFrame(reconcileFrame);
    reconcileFrame = requestAnimationFrame(() => {
      reconcileFrame = 0;
      observer.disconnect();
      appendNewNavTabs();
      enforceSingleActiveTab();

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    });
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  window.addEventListener('popstate', () => syncActiveTabWithUrl());
  document.addEventListener('click', handleNavClick, true);
}

function handleNavClick(event) {
  const clickedEl = event.target.closest('[data-sidebar="menu-button"], a, button');
  if (!clickedEl) return;

  const label = clickedEl.textContent.replace(/\s+/g, ' ').trim().toLowerCase();

  if (label === 'skill check') {
    event.preventDefault();
    event.stopPropagation();
    activeCustomTabLabel = 'skill check';
    enforceSingleActiveTab();
    updateUrlSilently('flr-practice');
    replaceSkillCheckContent();
    return;
  }

  if (label === 'payments') {
    event.preventDefault();
    event.stopPropagation();
    activeCustomTabLabel = null;
    deactivateAllCustomTabs();
    window.location.assign('/payments');
    return;
  }

  if (label === 'full label review') {
    event.preventDefault();
    event.stopPropagation();
    activeCustomTabLabel = 'full label review';
    enforceSingleActiveTab();
    updateUrlSilently('Full Label Review');
    replaceMainContent('Full Label Review');
    return;
  }

  if (NATIVE_PROTECTED_TABS.has(label)) {
    activeCustomTabLabel = null;
    deactivateAllCustomTabs();
    return;
  }

  const navTarget = clickedEl.dataset.navTarget;
  const isAtlasNav = clickedEl.dataset.atlasNav === 'true';

  if (!isAtlasNav && !navTarget) return;

  const pageName = navTarget || clickedEl.textContent.trim();
  if (!pageName) return;

  event.preventDefault();
  event.stopPropagation();

  activeCustomTabLabel = pageName.toLowerCase();
  enforceSingleActiveTab();
  updateUrlSilently(pageName);
  replaceMainContent(pageName);
}

function getNavigationMenuList() {
  if (navigationMenuCache?.isConnected) return navigationMenuCache;

  const skillCheckEl = Array.from(
    document.querySelectorAll('[data-sidebar="menu-button"], a, button')
  ).find((el) => el.textContent.trim().toLowerCase() === 'skill check');

  if (skillCheckEl) {
    const menuList = skillCheckEl.closest('ul[data-sidebar="menu"]');
    if (menuList) {
      navigationMenuCache = { menuList, sampleButton: skillCheckEl };
      return navigationMenuCache;
    }
  }

  const contentMenu = document.querySelector('[data-sidebar="content"] ul[data-sidebar="menu"]');
  if (contentMenu) {
    navigationMenuCache = {
      menuList: contentMenu,
      sampleButton: contentMenu.querySelector('[data-sidebar="menu-button"]')
    };
    return navigationMenuCache;
  }

  return null;
}

const NAV_ITEM_ICONS = {
  'Full Label Review': '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-clipboard-check"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>'
};

function appendNewNavTabs() {
  const navData = getNavigationMenuList();
  if (!navData || !navData.menuList) return;

  const { menuList, sampleButton } = navData;

  Array.from(menuList.querySelectorAll('[data-sidebar="menu-item"]')).forEach((li) => {
    li.setAttribute('data-native-atlas-tab', 'true');
  });

  const buttonClass = sampleButton
    ? sampleButton.className
    : 'peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left outline-none ring-sidebar-ring transition-[width,height,padding] focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground h-8 text-sm';

  NEW_NAV_ITEMS.forEach((label) => {
    if (label === 'Skill Check' || label === 'Payments') {
      const nativeButton = Array.from(menuList.querySelectorAll('[data-sidebar="menu-button"]')).find((el) =>
        el.textContent.trim().toLowerCase() === label.toLowerCase()
      );
      if (nativeButton && label === 'Skill Check') {
        nativeButton.dataset.atlasNav = 'true';
      }
      return;
    }

    let btn = Array.from(menuList.querySelectorAll('[data-atlas-nav="true"]')).find((el) =>
      el.textContent.trim().toLowerCase() === label.toLowerCase()
    );

    if (!btn) {
      const li = document.createElement('li');
      li.setAttribute('data-sidebar', 'menu-item');
      li.className = 'group/menu-item relative';

      btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-sidebar', 'menu-button');
      btn.setAttribute('data-size', 'default');
      btn.setAttribute('data-active', 'false');
      btn.dataset.atlasNav = 'true';
      btn.className = buttonClass;

      li.appendChild(btn);
    }

    const li = btn.closest('[data-sidebar="menu-item"]') || btn;
    const existingIcon = btn.querySelector('svg');
    if (!existingIcon) {
      btn.insertAdjacentHTML('afterbegin', NAV_ITEM_ICONS[label]);
    }

    let span = Array.from(btn.children).find((child) => child.tagName === 'SPAN');
    if (!span) {
      span = document.createElement('span');
      span.textContent = label;
      btn.appendChild(span);
    } else {
      span.textContent = label;
    }

    if (li.parentElement !== menuList) menuList.appendChild(li);
  });

  const desiredItems = [];
  NEW_NAV_ITEMS.forEach((label) => {
    if (label === 'Skill Check' || label === 'Payments') {
      const nativeButton = Array.from(menuList.querySelectorAll('[data-sidebar="menu-button"]')).find((el) =>
        el.textContent.trim().toLowerCase() === label.toLowerCase()
      );
      if (nativeButton) desiredItems.push(nativeButton.closest('[data-sidebar="menu-item"]') || nativeButton);
      return;
    }

    const customButton = Array.from(menuList.querySelectorAll('[data-atlas-nav="true"]')).find((el) =>
      el.textContent.trim().toLowerCase() === label.toLowerCase()
    );
    if (customButton) desiredItems.push(customButton.closest('[data-sidebar="menu-item"]') || customButton);
  });

  const currentlyDesired = desiredItems.every((item, index) =>
    item.parentElement === menuList && menuList.children[index] === item
  );

  if (!currentlyDesired) {
    desiredItems.forEach((item) => menuList.appendChild(item));

    const desiredSet = new Set(desiredItems);
    Array.from(menuList.children).forEach((item) => {
      if (!desiredSet.has(item)) menuList.appendChild(item);
    });
  }
  hideProtectedTabs();
}

function getAllNavigationButtons() {
  const navData = getNavigationMenuList();
  if (!navData || !navData.menuList) return [];
  return Array.from(navData.menuList.querySelectorAll('[data-sidebar="menu-button"]'));
}

function slugify(pageName) {
  return pageName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function handleNotFoundFallback() {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!path) return;
  if (!ROUTE_CONTENT[path]) return;

  const hasRealContent = Boolean(
    document.querySelector('main[data-app-main] > div.flex.flex-1.flex-col.gap-6.p-6') ||
    document.querySelector('main[data-app-main]') ||
    document.querySelector('main div.flex.flex-1.flex-col.gap-6.p-6') ||
    document.querySelector('div.flex.flex-1.flex-col.gap-6.p-6')
  );
  if (hasRealContent) return;

  const looksLike404 = Boolean(
    document.querySelector('.next-error-h1') ||
    document.body.innerText.includes('This page could not be found') ||
    document.body.innerText.includes('404')
  );
  if (!looksLike404) return;

  const matchedButton = getAllNavigationButtons().find((el) =>
    el.dataset.atlasNav === 'true' && slugify(el.textContent) === path
  );
  if (matchedButton) {
    activeCustomTabLabel = matchedButton.textContent.trim().toLowerCase();
    enforceSingleActiveTab();
    replaceMainContent(matchedButton.textContent.trim());
  } else {
    replaceMainContent(path.replace(/-/g, ' '));
  }
}

function syncActiveTabWithUrl() {
  const currentPath = window.location.pathname
    .replace(/^\/+|\/+$/g, '')
    .replace(/_/g, '-')
    .toLowerCase();

  if (currentPath === 'flr-practice') {
    activeCustomTabLabel = 'skill check';
    enforceSingleActiveTab();
    replaceSkillCheckContent();
    return;
  }

  if (currentPath === 'payments' && activeCustomTabLabel === 'skill check') {
    window.location.reload();
    return;
  }

  const allButtons = getAllNavigationButtons();
  const matchedCustom = allButtons.find((el) => {
    if (el.dataset.atlasNav !== 'true') return false;
    return slugify(el.textContent) === currentPath;
  });

  if (matchedCustom) {
    activeCustomTabLabel = matchedCustom.textContent.trim().toLowerCase();
    enforceSingleActiveTab();
    replaceMainContent(matchedCustom.textContent.trim());
    return;
  }

  handleNotFoundFallback();

  if (!activeCustomTabLabel) {
    deactivateAllCustomTabs();
  }
}

function enforceSingleActiveTab() {
  if (!activeCustomTabLabel || NATIVE_PROTECTED_TABS.has(activeCustomTabLabel)) return;

  const allButtons = getAllNavigationButtons();
  if (allButtons.length === 0) return;

  allButtons.forEach((btn) => {
    const label = btn.textContent.trim().toLowerCase();
    const shouldBeActive = btn.dataset.atlasNav === 'true' && label === activeCustomTabLabel;
    const targetValue = shouldBeActive ? 'true' : 'false';

    if (btn.getAttribute('data-active') !== targetValue) {
      btn.setAttribute('data-active', targetValue);
    }
  });
}

function deactivateAllCustomTabs() {
  const allButtons = getAllNavigationButtons();
  allButtons.forEach((btn) => {
    if (btn.dataset.atlasNav === 'true' && btn.getAttribute('data-active') !== 'false') {
      btn.setAttribute('data-active', 'false');
    }
  });
}

function updateUrlSilently(pageName) {
  const slug = slugify(pageName);
  const newUrl = `${window.location.origin}/${slug}`;
  window.history.pushState({ page: pageName }, '', newUrl);
}

function getContentContainer() {
  return (
    document.querySelector('main[data-app-main] > div.flex.flex-1.flex-col.gap-6.p-6') ||
    document.querySelector('main[data-app-main]') ||
    document.querySelector('main div.flex.flex-1.flex-col.gap-6.p-6') ||
    document.querySelector('div.flex.flex-1.flex-col.gap-6.p-6') ||
    document.querySelector('main')
  );
}

function replaceMainContent(pageName) {
  const slug = slugify(pageName);
  const renderer = ROUTE_CONTENT[slug];
  if (!renderer) return;

  if (slug === 'flr-practice') {
    replaceSkillCheckContent();
    return;
  }

  const contentContainer = getContentContainer();
  if (!contentContainer) return;
  contentContainer.innerHTML = renderer();
  if (slug === 'full-label-review') {
    globalThis.AtlasFlr?.mount(contentContainer.querySelector('#atlas-flr-root'));
  }
}

function replaceSkillCheckContent() {
  const currentPath = window.location.pathname
    .replace(/^\/+|\/+$/g, '')
    .replace(/_/g, '-')
    .toLowerCase();
  if (currentPath !== 'flr-practice') return;

  const renderer = ROUTE_CONTENT['flr-practice'];
  const currentMain = document.querySelector('main[data-app-main]');
  if (!renderer || !currentMain) return;

  const template = document.createElement('template');
  template.innerHTML = renderer().trim();
  const replacementMain = template.content.querySelector('main[data-app-main]');
  if (!replacementMain) return;

  if (currentMain.className !== replacementMain.className) {
    currentMain.className = replacementMain.className;
  }
  if (currentMain.innerHTML !== replacementMain.innerHTML) {
    currentMain.innerHTML = replacementMain.innerHTML;
  }
}

const VISIBLE_NAV_ITEMS = new Set(['skill check', 'payments', 'full label review']);

function hideProtectedTabs() {
  const navData = getNavigationMenuList();
  if (!navData || !navData.menuList) return;

  Array.from(navData.menuList.querySelectorAll('[data-sidebar="menu-item"]')).forEach((li) => {
    const btn = li.querySelector('[data-sidebar="menu-button"]');
    if (!btn) return;
    const label = btn.textContent.trim().toLowerCase();
    const shouldShow = VISIBLE_NAV_ITEMS.has(label);
    li.style.display = shouldShow ? '' : 'none';
    if (shouldShow) li.removeAttribute('data-atlas-hidden');
    else li.setAttribute('data-atlas-hidden', 'true');
  });
}