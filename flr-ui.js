(() => {
  const state = {
    root: null,
    view: 'batches',
    theme: 'light',
    batches: [],
    episodes: [],
    selectedBatchId: null,
    selectedBatch: null,
    assignment: null,
    segments: [],
    releaseRemaining: 2,
    findText: '',
    replaceText: '',
    notice: '',
    busy: ''
  };

  const styles = `
    .atlas-flr { min-height:calc(100vh - 6rem); width:100%; background:#fff; color:#18181b; color-scheme:light; font:14px/1.5 ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
    .atlas-flr * { box-sizing:border-box; }
    .atlas-flr h1,.atlas-flr h2,.atlas-flr h3,.atlas-flr p { margin:0; }
    .atlas-flr button,.atlas-flr input,.atlas-flr textarea { font:inherit; }
    .atlas-flr button { cursor:pointer; }
    .atlas-flr button:disabled { cursor:not-allowed; opacity:.55; }
    .atlas-flr-head { display:flex; align-items:center; justify-content:space-between; gap:12px; border-bottom:1px solid #e4e4e7; padding:16px; }
    .atlas-flr-head h1 { font-size:18px; font-weight:600; }
    .atlas-flr-muted { color:#71717a; }
    .atlas-flr-tabs { display:flex; align-items:center; gap:16px; border-bottom:1px solid #e4e4e7; background:#fff; padding:0 16px; color:#52525b; }
    .atlas-flr-tab { border:0; border-bottom:2px solid transparent; background:transparent; color:inherit; border-radius:0; padding:12px 4px 10px; font-weight:500; white-space:nowrap; }
    .atlas-flr-tab.active { color:#18181b; border-bottom-color:#18181b; }
    .atlas-flr-tab span { margin-left:5px; opacity:.75; }
    .atlas-flr-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:12px; }
    .atlas-flr-card,.atlas-flr-panel { border:1px solid #e4e4e7; border-radius:13px; background:#fff; padding:18px; box-shadow:0 1px 2px #00000008; }
    .atlas-flr-card { width:100%; text-align:left; transition:border-color .15s,box-shadow .15s,transform .15s; }
    .atlas-flr-card:hover { border-color:#a1a1aa; box-shadow:0 5px 16px #0000000d; transform:translateY(-1px); }
    .atlas-flr-cardtop,.atlas-flr-row,.atlas-flr-actions { display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .atlas-flr-cardtop { margin-bottom:14px; }
    .atlas-flr-card h2,.atlas-flr-panel h2 { font-size:16px; font-weight:700; }
    .atlas-flr-badge { display:inline-flex; border-radius:999px; background:#f4f4f5; padding:3px 9px; color:#52525b; font-size:12px; font-weight:600; text-transform:capitalize; }
    .atlas-flr-stat { color:#52525b; font-size:13px; }
    .atlas-flr-empty { border:1px dashed #d4d4d8; border-radius:13px; padding:30px 20px; text-align:center; background:#fafafa; }
    .atlas-flr-empty h2 { font-size:16px; margin-bottom:6px; }
    .atlas-flr-list { display:flex; flex-direction:column; gap:10px; }
    .atlas-flr-episode { display:flex; align-items:center; justify-content:space-between; gap:14px; border:1px solid #e4e4e7; border-radius:12px; background:#fff; padding:15px 16px; }
    .atlas-flr-episode h3 { font-size:14px; font-weight:700; }
    .atlas-flr-button { border:1px solid #d4d4d8; border-radius:9px; background:#fff; color:#27272a; padding:8px 12px; font-weight:600; }
    .atlas-flr-button:hover:not(:disabled) { background:#f4f4f5; }
    .atlas-flr-button.primary { background:#18181b; border-color:#18181b; color:#fff; }
    .atlas-flr-button.primary:hover:not(:disabled) { background:#3f3f46; }
    .atlas-flr-button.danger { color:#b91c1c; border-color:#fecaca; }
    .atlas-flr-notice { border:1px solid #bfdbfe; background:#eff6ff; color:#1e3a8a; border-radius:10px; padding:10px 12px; margin:0 0 14px; }
    .atlas-flr-notice.error { border-color:#fecaca; background:#fef2f2; color:#991b1b; }
    .atlas-flr-panel { margin-bottom:14px; }
    .atlas-flr-panel h2 { margin-bottom:10px; }
    .atlas-flr-video { width:100%; max-height:480px; display:block; background:#09090b; border-radius:10px; }
    .atlas-flr-videoempty { display:grid; place-items:center; min-height:220px; border-radius:10px; background:#18181b; color:#e4e4e7; text-align:center; padding:20px; }
    .atlas-flr-segments { display:flex; flex-direction:column; gap:12px; }
    .atlas-flr-segment { border:1px solid #e4e4e7; border-radius:12px; padding:15px; }
    .atlas-flr-segment.accepted { border-color:#86efac; background:#f0fdf4; }
    .atlas-flr-segment-head { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:11px; }
    .atlas-flr-segment-head strong { font-size:13px; }
    .atlas-flr-original { background:#f4f4f5; border-radius:8px; padding:10px; white-space:pre-wrap; overflow-wrap:anywhere; margin-bottom:9px; color:#52525b; }
    .atlas-flr textarea { width:100%; min-height:96px; resize:vertical; border:1px solid #d4d4d8; border-radius:8px; padding:10px; color:#18181b; background:#fff; }
    .atlas-flr textarea:focus,.atlas-flr input:focus { outline:2px solid #a1a1aa; outline-offset:1px; }
    .atlas-flr-find { display:grid; grid-template-columns:1fr 1fr auto; gap:8px; }
    .atlas-flr input { width:100%; min-width:0; border:1px solid #d4d4d8; border-radius:8px; padding:8px 10px; }
    .atlas-flr-progress { height:8px; overflow:hidden; border-radius:999px; background:#e4e4e7; margin-top:10px; }
    .atlas-flr-progress > span { display:block; height:100%; background:#16a34a; }
    .atlas-flr-actions { justify-content:flex-start; flex-wrap:wrap; margin-top:14px; }
    .atlas-flr-back { margin-bottom:14px; }
    .atlas-flr-toolbar { display:flex; gap:8px; }
    .atlas-flr-iconbtn { display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border:1px solid #d4d4d8; border-radius:6px; background:#fff; color:#27272a; }
    .atlas-flr-iconbtn:hover:not(:disabled),.atlas-flr-button:hover:not(:disabled) { background:#f4f4f5; }
    .atlas-flr-iconbtn svg { width:16px; height:16px; }
    .atlas-flr-tabpanel { margin:0; padding:16px; }
    .atlas-flr-subhead { margin:0 0 8px !important; color:#52525b; font-size:14px; font-weight:600; }
    .atlas-flr-batch-row,.atlas-flr-episode-row { display:flex; width:100%; align-items:center; justify-content:space-between; gap:12px; border:0; border-bottom:1px solid #e4e4e7; background:#fff; padding:16px 0; color:#18181b; text-align:left; }
    .atlas-flr-batch-row:hover,.atlas-flr-episode-row:hover { background:#fafafa; }
    .atlas-flr-rowmain { display:block; min-width:0; overflow-wrap:anywhere; }
    .atlas-flr-rowtitle { display:block; font-weight:500; }
    .atlas-flr-rowmeta { display:block; margin-top:4px; color:#52525b; font-size:12px; }
    .atlas-flr-rowbadge { display:inline-block; margin-top:5px; border:1px solid #d4d4d8; border-radius:4px; padding:1px 8px; color:#3f3f46; font-size:12px; }
    .atlas-flr-payout { margin-left:8px; color:#166534; font-size:14px; }
    .atlas-flr-chevron { flex:0 0 auto; width:16px; height:16px; color:#71717a; }
    .atlas-flr[data-full-label-theme="dark"] { background:#18181b; color:#fafafa; color-scheme:dark; }
    .atlas-flr[data-full-label-theme="dark"] .atlas-flr-head,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-tabs,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-batch-row,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-episode-row { background:#18181b; color:#fafafa; border-color:#52525b; }
    .atlas-flr[data-full-label-theme="dark"] .atlas-flr-tab.active { color:#fafafa; border-bottom-color:#fafafa; }
    .atlas-flr[data-full-label-theme="dark"] .atlas-flr-muted,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-rowmeta,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-subhead { color:#d4d4d8; }
    .atlas-flr[data-full-label-theme="dark"] .atlas-flr-iconbtn,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-button,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-panel,.atlas-flr[data-full-label-theme="dark"] .atlas-flr-segment { background:#27272a; color:#fafafa; border-color:#52525b; }
    .atlas-flr[data-full-label-theme="dark"] .atlas-flr-original { background:#27272a; color:#e4e4e7; }
    .atlas-flr[data-full-label-theme="dark"] .atlas-flr-payout { color:#bbf7d0; }
    @media (max-width:620px) { .atlas-flr-episode { align-items:flex-start; flex-direction:column; } .atlas-flr-find { grid-template-columns:1fr; } }
  `;

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function safeMediaUrl(value) {
    if (!value) return '';
    try {
      const url = new URL(value, window.location.href);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch {
      return '';
    }
  }

  function money(cents) {
    return `$${(Number(cents || 0) / 100).toFixed(2)}`;
  }

  function timecode(ms) {
    const seconds = Math.floor(Math.max(0, Number(ms || 0)) / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return hours
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
      : `${minutes}:${String(remainder).padStart(2, '0')}`;
  }

  async function api(path, method = 'GET', body) {
    const response = await chrome.runtime.sendMessage({ type: 'flr-api-request', path, method, body });
    if (!response?.ok) {
      throw new Error(response?.data?.error || `Request failed (${response?.status || 'offline'})`);
    }
    return response.data || {};
  }

  function injectStyles() {
    if (document.getElementById('atlas-flr-styles')) return;
    const style = document.createElement('style');
    style.id = 'atlas-flr-styles';
    style.textContent = styles;
    (document.head || document.documentElement).appendChild(style);
  }

  function activeEpisodeCount() {
    return state.episodes.length;
  }

  const switchboardThemeStyles = `[data-full-label-theme="dark"], [data-full-label-theme="dark"] .bg-white { background-color:#18181b; color:#fafafa; color-scheme:dark; }
[data-full-label-theme="dark"] .text-zinc-900 { color:#fafafa; }
[data-full-label-theme="dark"] :is(.text-zinc-500,.text-zinc-600,.text-zinc-700) { color:#d4d4d8; }
[data-full-label-theme="dark"] :is(.border-zinc-200,.border-zinc-300) { border-color:#52525b; }
[data-full-label-theme="dark"] .bg-emerald-50 { background-color:#052e16; }
[data-full-label-theme="dark"] .bg-emerald-100 { background-color:#14532d; }
[data-full-label-theme="dark"] :is(.text-emerald-800,.text-emerald-900) { color:#bbf7d0; }
[data-full-label-theme="dark"] :is(.text-red-700,.text-red-800) { color:#fca5a5; }
[data-full-label-theme="dark"] .text-amber-800 { color:#fcd34d; }
[data-full-label-theme="dark"] .bg-red-50 { background-color:#450a0a; }
[data-full-label-theme="dark"] button[aria-pressed="true"] { color:#93c5fd; border-color:#93c5fd; }
[data-full-label-theme="dark"] button:hover:not(:disabled) { background-color:#3f3f46; }`;

  function render() {
    if (!state.root?.isConnected) return;
    const notice = state.notice
      ? `<div class="atlas-flr-notice ${state.noticeIsError ? 'error' : ''}" role="${state.noticeIsError ? 'alert' : 'status'}">${escapeHtml(state.notice)}</div>`
      : '';
    const busy = state.busy ? `<p class="atlas-flr-muted" role="status">${escapeHtml(state.busy)}</p>` : '';
    const episodesSelected = state.view === 'episodes' || state.view === 'workboard';
    const content = state.view === 'workboard'
      ? renderWorkboard()
      : state.view === 'episodes'
        ? renderEpisodes()
        : state.view === 'batch'
          ? renderBatch()
          : renderBatches();
    const themeLabel = state.theme === 'light' ? 'Use dark theme' : 'Use light theme';
    const themeIcon = state.theme === 'light'
      ? '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>'
      : '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path>';
    const batchTab = !episodesSelected;
    const batchesTabId = 'atlas-flr-trigger-batches';
    const episodesTabId = 'atlas-flr-trigger-episodes';

    state.root.innerHTML = `
      <div class="flex flex-1 flex-col gap-6 p-6">
        <section data-full-label-theme="${state.theme}" class="min-h-[calc(100vh-6rem)] w-full bg-white text-zinc-900 [color-scheme:light]" dir="ltr" data-orientation="horizontal">
          <style>${switchboardThemeStyles}</style>
          <header class="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 p-4">
            <h1 class="text-lg font-semibold">Full Label Review</h1>
            <button type="button" class="inline-flex items-center justify-center gap-2 rounded border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Refresh workspace" title="Refresh workspace" data-action="refresh-workspace"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-refresh-cw size-4"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path><path d="M8 16H3v5"></path></svg></button>
            <button type="button" class="inline-flex items-center justify-center gap-2 rounded border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40" aria-label="${themeLabel}" title="${themeLabel}" data-action="toggle-theme"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide ${state.theme === 'light' ? 'lucide-moon' : 'lucide-sun'} size-4">${themeIcon}</svg></button>
          </header>
          <div role="tablist" aria-orientation="horizontal" class="items-center p-1 flex h-auto justify-start gap-4 rounded-none border-b border-zinc-200 bg-white px-4 py-0 text-zinc-600" aria-label="Review views" tabindex="0" data-orientation="horizontal">
            <button type="button" role="tab" aria-selected="${batchTab}" aria-controls="atlas-flr-content-batches" data-state="${batchTab ? 'active' : 'inactive'}" id="${batchesTabId}" class="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 rounded-none border-b-2 border-transparent px-1 py-3 data-[state=active]:border-zinc-900 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-none" tabindex="-1" data-orientation="horizontal" data-radix-collection-item="" data-action="show-batches">Active Batches</button>
            <button type="button" role="tab" aria-selected="${episodesSelected}" aria-controls="atlas-flr-content-episodes" data-state="${episodesSelected ? 'active' : 'inactive'}" id="${episodesTabId}" class="inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 rounded-none border-b-2 border-transparent px-1 py-3 data-[state=active]:border-zinc-900 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-none" tabindex="-1" data-orientation="horizontal" data-radix-collection-item="" data-action="show-episodes">My Episodes (<!-- -->${activeEpisodeCount()}<!-- -->)</button>
          </div>
          <div data-state="active" data-orientation="horizontal" role="tabpanel" aria-labelledby="${episodesSelected ? episodesTabId : batchesTabId}" id="${episodesSelected ? 'atlas-flr-content-episodes' : 'atlas-flr-content-batches'}" tabindex="0" class="ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 mt-0 p-4">${notice}${busy}${content}</div>
        </section>
      </div>`;
  }

  function renderBatches() {
    const groups = [
      { title: 'Active Batches', status: 'active', empty: 'No active batches right now.' },
      { title: 'Paused', status: 'paused', empty: 'No paused batches.' },
      { title: 'Completed', status: 'completed', empty: 'No completed batches.' }
    ];
    return `<div class="space-y-8">${groups.map((group) => {
      const batches = state.batches.filter((batch) => batch.status === group.status);
      const cards = batches.map((batch) => `
        <button aria-label="Open batch ${escapeHtml(batch.batch_code)}" type="button" data-action="open-batch" data-id="${Number(batch.id)}" class="flex min-h-28 w-full items-start justify-between gap-4 rounded-md border border-zinc-200 bg-white p-4 text-left enabled:hover:border-zinc-400 enabled:hover:bg-zinc-50 disabled:cursor-default disabled:bg-zinc-50">
          <span class="min-w-0 break-words"><span class="font-semibold text-zinc-900">${escapeHtml(batch.batch_code)}</span><span class="mt-2 block text-xs leading-5 text-zinc-600">${escapeHtml(batch.source_key || '')}</span></span>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right mt-0.5 size-4 shrink-0 text-zinc-500" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>
        </button>`).join('');
      return `<section aria-label="${group.title}"><h2 class="mb-3 text-sm font-semibold text-zinc-700">${group.title}</h2>${batches.length ? `<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">${cards}</div>` : `<p class="text-sm text-zinc-500">${group.empty}</p>`}</section>`;
    }).join('')}</div>`;
  }

  function renderBatch() {
    const batch = state.selectedBatch;
    if (!batch) return `<div class="atlas-flr-empty"><h2>Loading batch</h2><p class="atlas-flr-muted">Checking availability…</p></div>`;
    const hasWork = Number(batch.available_count) > 0;
    return `
      <button type="button" class="atlas-flr-button atlas-flr-back" data-action="show-batches">← Back to batches</button>
      <section class="atlas-flr-panel">
        <div class="atlas-flr-cardtop"><div><h2>${escapeHtml(batch.batch_code)}</h2><p class="atlas-flr-muted">${escapeHtml(batch.source_name)}</p></div><span class="atlas-flr-badge">${escapeHtml(batch.status)}</span></div>
        <div class="atlas-flr-row"><span>Episode reward</span><strong>${money(batch.pay_cents)}</strong></div>
        <div class="atlas-flr-row" style="margin-top:8px"><span>Available episodes</span><strong>${Number(batch.available_count)}</strong></div>
        ${hasWork && batch.status === 'active'
          ? `<p class="atlas-flr-muted" style="margin-top:12px">Reserve an episode to add it to My Episodes.</p><div class="atlas-flr-actions"><button type="button" class="atlas-flr-button primary" data-action="reserve" data-id="${Number(batch.id)}">Reserve one episode</button></div>`
          : `<div class="atlas-flr-empty" style="margin-top:16px"><h2>${batch.status === 'active' ? 'No work available in this batch right now' : 'This batch is not accepting reservations'}</h2><p class="atlas-flr-muted">Check another batch or come back later.</p></div>`}
      </section>`;
  }

  function renderEpisodes() {
    const list = state.episodes.filter((episode) => state.selectedBatchId === null || Number(episode.batch_id) === Number(state.selectedBatchId));
    const rows = list.map((episode) => {
      const reviewed = Number(episode.reviewed_count || 0);
      const total = Number(episode.segment_count || 0);
      const description = episode.description || episode.source_key;
      return `
        <button type="button" class="atlas-flr-episode-row" data-action="open-episode" data-id="${Number(episode.assignment_id)}" aria-label="Open episode ${escapeHtml(episode.source_key)}">
          <span class="atlas-flr-rowmain">
            <span class="atlas-flr-rowtitle">${escapeHtml(description)}</span>
            <span class="atlas-flr-rowmeta">${escapeHtml(episode.source_key)} · ${reviewed} / ${total} reviewed</span>
            <span class="atlas-flr-rowbadge">${escapeHtml(episode.batch_code)}</span>
            <span class="atlas-flr-payout">Pays ${money(episode.pay_cents)} when submitted</span>
          </span>
          <svg class="atlas-flr-chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>
        </button>`;
    }).join('');
    return `
      <section>
        <h2 class="atlas-flr-subhead">Your Episodes</h2>
        ${state.selectedBatchId !== null ? `<div class="atlas-flr-actions"><button type="button" class="atlas-flr-button" data-action="clear-filter">Show all my episodes</button></div>` : ''}
        ${rows || `<div class="atlas-flr-empty"><h2>${state.selectedBatchId !== null ? 'No active episodes in this batch' : 'No reserved episodes yet'}</h2><p class="atlas-flr-muted">Choose an active batch to check availability and reserve an episode.</p></div>`}
      </section>`;
  }

  function renderWorkboard() {
    const assignment = state.assignment;
    if (!assignment) return `<div class="atlas-flr-empty"><h2>Loading episode</h2><p class="atlas-flr-muted">Opening your workboard…</p></div>`;
    const acceptedCount = state.segments.filter((segment) => segment.accepted).length;
    const total = state.segments.length;
    const percent = total ? Math.round(acceptedCount / total * 100) : 0;
    const media = safeMediaUrl(assignment.original_url || assignment.preview_url);
    const segmentCards = state.segments.map((segment) => `
      <article class="atlas-flr-segment ${segment.accepted ? 'accepted' : ''}">
        <div class="atlas-flr-segment-head">
          <strong><button type="button" class="atlas-flr-button" data-action="seek" data-start="${Number(segment.start_ms)}">${timecode(segment.start_ms)} – ${timecode(segment.end_ms)}</button> · Segment ${Number(segment.ordinal)}</strong>
          <button type="button" class="atlas-flr-button ${segment.accepted ? 'primary' : ''}" data-action="accept" data-id="${Number(segment.id)}">${segment.accepted ? '✓ Accepted' : 'Accept'}</button>
        </div>
        <div class="atlas-flr-original"><strong>Original label</strong><br>${escapeHtml(segment.original_label)}</div>
        <textarea maxlength="4000" data-segment-text="${Number(segment.id)}" aria-label="Reviewed label for segment ${Number(segment.ordinal)}">${escapeHtml(segment.label_text)}</textarea>
        <div class="atlas-flr-muted" style="text-align:right;font-size:12px"><span data-char-count="${Number(segment.id)}">${String(segment.label_text || '').length}</span> / 4000</div>
      </article>`).join('');

    return `
      <button type="button" class="atlas-flr-button atlas-flr-back" data-action="back-to-episodes">← My Episodes</button>
      <div class="atlas-flr-row" style="align-items:flex-start;margin-bottom:14px">
        <div><h2 style="font-size:18px">${escapeHtml(assignment.source_key)}</h2><p class="atlas-flr-muted">${escapeHtml(assignment.batch_code)} · ${money(assignment.pay_cents)} when submitted</p></div>
        <span class="atlas-flr-badge">${escapeHtml(assignment.assignment_status.replace('_', ' '))}</span>
      </div>
      <section class="atlas-flr-panel">
        ${media
          ? `<video class="atlas-flr-video" controls playsinline preload="metadata" src="${escapeHtml(media)}"></video>`
          : `<div class="atlas-flr-videoempty">A video URL has not been imported for this episode yet.</div>`}
        ${assignment.preview_url && assignment.original_url && assignment.preview_url !== assignment.original_url
          ? `<p style="margin-top:9px"><a href="${escapeHtml(safeMediaUrl(assignment.original_url))}" target="_blank" rel="noopener noreferrer">Open original video in a new tab</a></p>` : ''}
      </section>
      <section class="atlas-flr-panel">
        <div class="atlas-flr-row"><div><h2>Episodes</h2><p class="atlas-flr-muted">${acceptedCount} / ${total} reviewed</p></div><strong>${percent}%</strong></div>
        <div class="atlas-flr-progress" aria-label="${percent}% reviewed"><span style="width:${percent}%"></span></div>
      </section>
      <section class="atlas-flr-panel">
        <h2>Find and replace</h2>
        <div class="atlas-flr-find">
          <input type="text" data-find value="${escapeHtml(state.findText)}" placeholder="Find text" aria-label="Find text">
          <input type="text" data-replace value="${escapeHtml(state.replaceText)}" placeholder="Replace with" aria-label="Replacement text">
          <button type="button" class="atlas-flr-button" data-action="apply-replace" ${state.findText ? '' : 'disabled'}>Replace all</button>
        </div>
      </section>
      <section class="atlas-flr-segments">${segmentCards || `<div class="atlas-flr-empty"><h2>No segments were imported</h2></div>`}</section>
      <div class="atlas-flr-actions">
        <button type="button" class="atlas-flr-button" data-action="pause">Pause</button>
        <button type="button" class="atlas-flr-button" data-action="save">Save progress</button>
        <button type="button" class="atlas-flr-button primary" data-action="submit" ${acceptedCount !== total || !total ? 'disabled' : ''}>Submit episode</button>
        <button type="button" class="atlas-flr-button danger" data-action="release" ${state.releaseRemaining <= 0 ? 'disabled' : ''}>Release episode</button>
        <button type="button" class="atlas-flr-button" data-action="report">Report a problem</button>
      </div>
      <p class="atlas-flr-muted" style="margin-top:7px">${Number(state.releaseRemaining)} of 2 releases available now (rolling hour).</p>`;
  }

  function showError(error) {
    state.notice = error?.message || String(error || 'Something went wrong');
    state.noticeIsError = true;
  }

  function showNotice(message) {
    state.notice = message;
    state.noticeIsError = false;
  }

  async function runBusy(label, action) {
    state.busy = label;
    state.notice = '';
    render();
    try {
      await action();
    } catch (error) {
      showError(error);
    } finally {
      state.busy = '';
      render();
    }
  }

  async function loadBatches() {
    const data = await api('/api/flr/batches');
    state.batches = data.batches || [];
  }

  async function loadEpisodes() {
    const data = await api('/api/flr/episodes');
    state.episodes = data.episodes || [];
    state.releaseRemaining = Number(data.release_remaining ?? 2);
  }

  async function openBatch(id) {
    state.selectedBatchId = Number(id);
    const batchFromList = state.batches.find((item) => Number(item.id) === Number(id));
    if (Number(batchFromList?.my_episodes_count || 0) > 0) {
      state.selectedBatchId = Number(id);
      state.view = 'episodes';
      await loadEpisodes();
      return;
    }
    state.view = 'batch';
    state.selectedBatch = null;
    render();
    const data = await api(`/api/flr/batches/${Number(id)}`);
    state.selectedBatch = data.batch;
  }

  async function reserveBatch(id) {
    const data = await api(`/api/flr/batches/${Number(id)}/reserve`, 'POST', { count: 1 });
    const reservedId = data.reserved?.[0]?.id;
    state.selectedBatchId = Number(id);
    state.view = 'episodes';
    await Promise.all([loadEpisodes(), loadBatches()]);
    showNotice('Episode reserved and added to My Episodes.');
    if (!reservedId) state.selectedBatchId = null;
  }

  async function openAssignment(id) {
    const data = await api(`/api/flr/assignments/${Number(id)}`);
    state.assignment = data.assignment;
    state.segments = (data.segments || []).map((segment) => ({ ...segment, label_text: segment.label_text ?? segment.original_label ?? '' }));
    state.view = 'workboard';
    state.selectedBatchId = Number(data.assignment.batch_id);
  }

  function progressPayload() {
    return state.segments.map((segment) => ({
      segment_id: Number(segment.id),
      label_text: String(segment.label_text || ''),
      accepted: Boolean(segment.accepted)
    }));
  }

  async function saveProgress() {
    if (!state.assignment) return;
    await api(`/api/flr/assignments/${Number(state.assignment.assignment_id)}/progress`, 'PATCH', { segments: progressPayload() });
    showNotice('Progress saved.');
  }

  async function returnToEpisodes(message = '') {
    state.view = 'episodes';
    state.assignment = null;
    state.segments = [];
    await loadEpisodes();
    if (message) showNotice(message);
  }

  async function handleAction(button) {
    const action = button.dataset.action;
    const id = Number(button.dataset.id);
    if (action === 'toggle-theme') {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      render();
    } else if (action === 'refresh-workspace') {
      await runBusy('Refreshing workspace…', async () => {
        if (state.view === 'episodes') await loadEpisodes();
        else if (state.view === 'workboard' && state.assignment) await openAssignment(state.assignment.assignment_id);
        else if (state.view === 'batch' && state.selectedBatchId !== null) {
          const data = await api(`/api/flr/batches/${Number(state.selectedBatchId)}`);
          state.selectedBatch = data.batch;
        } else await loadBatches();
      });
    } else if (action === 'show-batches') {
      state.view = 'batches';
      state.selectedBatchId = null;
      state.selectedBatch = null;
      state.notice = '';
      await runBusy('Loading batches…', async () => { await loadBatches(); });
    } else if (action === 'show-episodes' || action === 'refresh-episodes') {
      state.view = 'episodes';
      if (action === 'show-episodes') state.selectedBatchId = null;
      await runBusy('Loading your episodes…', async () => { await loadEpisodes(); });
    } else if (action === 'refresh') {
      await runBusy('Refreshing batches…', loadBatches);
    } else if (action === 'open-batch') {
      await runBusy('Checking batch availability…', () => openBatch(id));
    } else if (action === 'reserve') {
      await runBusy('Reserving an episode…', () => reserveBatch(id));
    } else if (action === 'open-episode') {
      await runBusy('Opening episode…', () => openAssignment(id));
    } else if (action === 'save') {
      await runBusy('Saving progress…', saveProgress);
    } else if (action === 'pause') {
      await runBusy('Saving and pausing…', async () => {
        const assignmentId = Number(state.assignment.assignment_id);
        await saveProgress();
        await api(`/api/flr/assignments/${assignmentId}/pause`, 'POST', {});
        await returnToEpisodes('Episode paused. It remains under My Episodes.');
      });
    } else if (action === 'release') {
      if (!window.confirm('Release this episode? Your saved progress will remain, and you can reserve other work later.')) return;
      await runBusy('Saving and releasing…', async () => {
        const assignmentId = Number(state.assignment.assignment_id);
        await saveProgress();
        await api(`/api/flr/assignments/${assignmentId}/release`, 'POST', {});
        state.selectedBatchId = null;
        await returnToEpisodes('Episode released.');
        await loadBatches();
      });
    } else if (action === 'submit') {
      const accepted = state.segments.filter((segment) => segment.accepted).length;
      if (!state.segments.length || accepted !== state.segments.length) return;
      await runBusy('Saving and submitting…', async () => {
        const assignmentId = Number(state.assignment.assignment_id);
        await saveProgress();
        await api(`/api/flr/assignments/${assignmentId}/submit`, 'POST', {});
        state.selectedBatchId = null;
        await returnToEpisodes('Episode submitted. Your payout has been recorded as pending.');
        await loadBatches();
      });
    } else if (action === 'report') {
      const message = window.prompt('Describe the problem with this episode (up to 4000 characters):');
      if (!message?.trim()) return;
      await runBusy('Sending report…', async () => {
        await api(`/api/flr/assignments/${Number(state.assignment.assignment_id)}/report`, 'POST', { message: message.trim() });
        showNotice('Problem report sent.');
      });
    } else if (action === 'accept') {
      const segment = state.segments.find((item) => Number(item.id) === id);
      if (!segment) return;
      segment.accepted = !segment.accepted;
      render();
    } else if (action === 'seek') {
      const video = state.root.querySelector('video');
      if (video && Number.isFinite(Number(button.dataset.start))) {
        video.currentTime = Number(button.dataset.start) / 1000;
        video.play().catch(() => {});
      }
    } else if (action === 'apply-replace') {
      const find = state.findText;
      if (!find) return;
      const matcher = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      state.segments.forEach((segment) => { segment.label_text = String(segment.label_text || '').replace(matcher, state.replaceText); });
      showNotice('Find and replace applied to all segment labels. Save progress to keep the changes.');
      render();
    } else if (action === 'back-to-episodes') {
      await runBusy('Loading your episodes…', () => returnToEpisodes());
    } else if (action === 'clear-filter') {
      state.selectedBatchId = null;
      render();
    }
  }

  function onInput(event) {
    if (event.target.matches('[data-segment-text]')) {
      const id = Number(event.target.dataset.segmentText);
      const segment = state.segments.find((item) => Number(item.id) === id);
      if (segment) segment.label_text = event.target.value;
      const counter = state.root.querySelector(`[data-char-count="${id}"]`);
      if (counter) counter.textContent = String(event.target.value.length);
    } else if (event.target.matches('[data-find]')) {
      state.findText = event.target.value;
      const button = state.root.querySelector('[data-action="apply-replace"]');
      if (button) button.disabled = !state.findText;
    } else if (event.target.matches('[data-replace]')) {
      state.replaceText = event.target.value;
    }
  }

  function mount(root) {
    if (!root) return;
    injectStyles();
    state.root = root;
    if (!root.dataset.atlasFlrMounted) {
      root.dataset.atlasFlrMounted = 'true';
      root.addEventListener('click', (event) => {
        const button = event.target.closest('[data-action]');
        if (!button || !root.contains(button) || button.disabled) return;
        handleAction(button).catch((error) => { showError(error); render(); });
      });
      root.addEventListener('input', onInput);
    }
    state.view = 'batches';
    state.selectedBatchId = null;
    state.notice = '';
    render();
    runBusy('Loading batches…', loadBatches);
  }

  globalThis.AtlasFlr = { mount };
})();
