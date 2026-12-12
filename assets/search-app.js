import { searchSite } from '/assets/site-search.mjs';
import { searchBlogArticles } from '/assets/blog-search.mjs';

// Keep successful indexes between searches. Failure of one source must not hide the other.
const indexes = new Map();
function loadIndex(url) {
  if (!indexes.has(url)) {
    const promise = fetch(url, {signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined}).then(async res => {
      if (!res.ok) throw new Error('Search index unavailable');
      const records = await res.json();
      if (!Array.isArray(records)) throw new Error('Unexpected index');
      return records;
    }).catch(error => { indexes.delete(url); throw error; });
    indexes.set(url, promise);
  }
  return indexes.get(url);
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

const ANALYTICS_ENDPOINT = 'https://fujigaoka-analytics-worker.hiroyukio0122.workers.dev/api/click';
const ANALYTICS_SITE_ID = 'iwata-lifehack';
let searchTrackTimer = null;

function trackSearch(term) {
  const value = (term || '').trim().slice(0, 60);
  if (!value) return;
  clearTimeout(searchTrackTimer);
  searchTrackTimer = setTimeout(() => {
    try {
      fetch(ANALYTICS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site_id: ANALYTICS_SITE_ID,
          path: window.location.pathname + window.location.search,
          url: window.location.href,
          referrer: document.referrer || '',
          event_name: `search:${value}`,
        }),
        mode: 'cors',
        credentials: 'omit',
        keepalive: true,
      }).catch(() => {});
    } catch (e) {
      /* noop */
    }
  }, 700);
}

function logSearchQuery(query, hits) {
  try {
    const payload = JSON.stringify({
      query: (query || '').slice(0, 100),
      hits,
      path: window.location.pathname,
    });
    const url = '/api/search-log';
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([payload], { type: 'application/json' }));
    } else {
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
    }
  } catch (e) {
    /* noop */
  }
}

function renderHitList(label, matched) {
  if (!matched.length) return '';
  return `<h3>${label}</h3><ul>${matched
    .map(
      (page) =>
        `<li><a class="search-hit" href="${escapeHtml(page.href)}"><span class="result-ic" aria-hidden="true">${escapeHtml(page.icon)}</span><span><strong>${escapeHtml(page.title.startsWith(page.icon) ? page.title.slice(page.icon.length).trim() : page.title)}</strong>${page.title.endsWith(page.category) ? '' : '<span>' + escapeHtml(page.category) + '</span>'}</span><span aria-hidden="true">›</span></a></li>`
    )
    .join('')}</ul>`;
}

let requestId = 0;
let delay;
const input = document.getElementById('site-search-input');
const results = document.getElementById('search-results');
const form = input?.form;
const sources = ['/search-index.json', '/blog/search-index.json'];

function clearResults(focus = false) {
  ++requestId;
  clearTimeout(delay);
  clearTimeout(searchTrackTimer);
  results.replaceChildren();
  if (focus) {
    input.value = '';
    if (new URLSearchParams(location.search).has('q')) {
      const url = new URL(location.href);
      url.searchParams.delete('q');
      history.replaceState(history.state, '', url);
    }
    input.focus();
  }
}

async function search(explicit) {
  clearResults();
  const id = requestId;
  const query = input.value.trim().slice(0, 80);
  if (!query) { if (explicit) input.focus(); return; }
  results.innerHTML = '<p role="status">検索中です…</p>';
  const groups = await Promise.allSettled(sources.map(loadIndex));
  if (id !== requestId || input.value.trim().slice(0, 80) !== query) return;
  const missing = groups.map((g,i) => g.status === 'rejected' ? ['手続き・相談ガイド','ブログ記事'][i] : '').filter(Boolean);
  const items = groups.flatMap(g => g.value || []);
  const matched = searchSite(items, query);
  const count = matched.guides.length + matched.articles.length;
  const safeQuery = escapeHtml(query);
  const articleCount = searchBlogArticles(groups[1].value || [], query).length;
  const more = articleCount > matched.articles.length
    ? `<p><a class="search-hit" href="/blog/?q=${encodeURIComponent(query)}">ブログ記事の続きを見る（全${articleCount}件） →</a></p>` : '';
  let html = `<div class="search-tools"><h2>「${safeQuery}」の候補</h2><button type="button" data-clear>検索を解除</button></div>`;
  if (missing.length) html += `<p>${missing.join('・')}を読み込めませんでした。「探す」で再試行できます。</p>`;
  if (count) {
    html += renderHitList('手続き・相談ガイド', matched.guides);
    if (/空[き]?家|実家|相続した家|家を売|不動産売却/.test(query)) {
      html += '<a class="search-hit consultation-hit" href="#family-home-consultation" data-track-click="iwata_search_consultation"><span aria-hidden="true">🏡</span><span><strong>実家・空き家の相談先を選ぶ</strong><span>運営会社の富士ヶ丘サービスによる個別相談</span></span><span aria-hidden="true">›</span></a>';
    }
    html += renderHitList('ブログ記事', matched.articles) + more;
  } else {
    if (!missing.length) html += '<p>一致する項目がありません。短い言葉でもう一度お試しください。</p>';
    html += '<a class="search-hit" href="#category-links">13の分野から探す</a><a class="search-hit" href="https://www.city.iwata.shizuoka.jp/">磐田市公式サイトで探す</a>';
  }
  results.innerHTML = html;
  if (explicit) {
    input.blur();
    results.focus({preventScroll:true});
    results.scrollIntoView({block:'start'});
  }
  // Log committed terms only. Never log incomplete IME input or failed searches as misses.
  if (explicit && !missing.length) {
    trackSearch(query);
    logSearchQuery(query, count);
  }
}

if (form && results) {
  form.addEventListener('submit', event => { event.preventDefault(); search(true); });
  const queue = () => {
    clearResults();
    if (input.value.trim()) delay = setTimeout(() => search(false), 220);
  };
  input.addEventListener('compositionstart', () => clearResults());
  input.addEventListener('compositionend', queue);
  input.addEventListener('input', e => { if (!e.isComposing) queue(); });
  form.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.isComposing) clearResults(true);
  });
  results.addEventListener('click', e => { if (e.target.closest('[data-clear]')) clearResults(true); });
  document.querySelectorAll('.search-chip').forEach(chip => {
    chip.addEventListener('click', () => { input.value = chip.dataset.chip; search(true); });
  });
  const initial = new URLSearchParams(location.search).get('q');
  if (initial) { input.value = initial.slice(0, 80); search(true); }
}
