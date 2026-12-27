// Public site navigation only. Never reads visitor data, credentials or private content.
import snapshot from './network-snapshot.mjs';
export const VERSION = '2026-12-12.2';
export const SOURCE = 'https://fujigaoka-analytics-worker.hiroyukio0122.workers.dev/api/site-directory';
export const PATH = '/network-sites/';
export const CSS_PATH = '/_network-directory.css';
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function validateDirectory(value) {
  if (!Array.isArray(value?.groups) || !value.groups.length) throw Error('Missing public directory');
  const seen = new Set(), ids = new Set(), keys = new Set();
  for (const group of value.groups) {
    if (!/^[a-z-]+$/.test(group.key) || typeof group.title !== 'string' || group.title.length > 200 || !Array.isArray(group.sites)) throw Error('Invalid directory group');
    if (keys.has(group.key) || !group.title.trim() || !group.sites.length) throw Error('Invalid group');
    keys.add(group.key);
    for (const site of group.sites) {
      if (typeof site.id !== 'string' || !site.id.trim() || ids.has(site.id) || !site.name?.trim()) throw Error('Invalid site');
      ids.add(site.id);
      const url = new URL(site.url);
      if (url.protocol !== 'https:' || url.username || url.password || seen.has(url.hostname) || typeof site.name !== 'string' || site.name.length > 200) throw Error('Invalid public site');
      seen.add(url.hostname);
    }
  }
  if (!keys.has("core") || seen.size < 59 || seen.size > 500) throw Error('Incomplete public directory');
  return value;
}
export const CSS = `
#atawi-network-directory{box-sizing:border-box;display:block;clear:both;width:100%;max-width:100%;margin:0;padding:20px max(16px,calc((100% - 1120px)/2));background:#f3f6f8;color:#172f3c;font:400 16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;letter-spacing:normal;position:relative;isolation:isolate}
#atawi-network-directory *{box-sizing:border-box;text-shadow:none;letter-spacing:normal}
#atawi-network-directory h2,#atawi-network-directory h3,#atawi-network-directory p{color:#172f3c;background:none;border:0;box-shadow:none;padding:0;margin:0 0 10px;line-height:1.5;text-align:left}
#atawi-network-directory h2{font-size:20px;font-weight:700}#atawi-network-directory h3{font-size:16px;font-weight:700;margin-top:16px}
#atawi-network-directory h2::before,#atawi-network-directory h2::after,#atawi-network-directory h3::before,#atawi-network-directory h3::after,#atawi-network-directory li::before,#atawi-network-directory li::after{content:none}
#atawi-network-directory a{color:#174b70;background:#fff;text-decoration:underline;text-underline-offset:3px;font-size:16px;line-height:1.5;opacity:1;overflow-wrap:anywhere}
#atawi-network-directory a:hover{background:#e4eef4;color:#103c5a}#atawi-network-directory a:focus-visible,#atawi-network-directory summary:focus-visible{outline:3px solid #a74400;outline-offset:3px}
#atawi-network-directory .an-links{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;list-style:none;padding:0;margin:0;width:100%}
#atawi-network-directory li{display:block;padding:0;margin:0;min-width:0;list-style:none}
#atawi-network-directory .an-links a{display:flex;align-items:center;min-height:44px;padding:8px 10px;border:1px solid #bdcbd4;border-radius:6px;font-weight:500;white-space:normal;word-break:normal;width:100%;height:100%}
#atawi-network-directory .an-core{grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:12px}
#atawi-network-directory .an-core a{background:#174b70;color:#fff;border-color:#174b70;font-weight:700}
#atawi-network-directory details{display:block;width:100%;margin:12px 0 0;padding:0;border:0;background:transparent;box-shadow:none;color:#172f3c}
#atawi-network-directory summary{display:list-item;cursor:pointer;padding:10px 0;min-height:44px;color:#172f3c;font-weight:700;font-size:16px;line-height:1.5;background:transparent;border:0;list-style:disclosure-closed inside}
#atawi-network-directory details[open]>summary{list-style-type:disclosure-open}#atawi-network-directory summary::before,#atawi-network-directory summary::after{content:none}
#atawi-network-directory .an-index{display:inline-block;padding:8px 10px;min-height:44px;border-radius:4px}
#atawi-network-directory .an-count{font-size:14px;color:#334f60}
@media(max-width:800px){#atawi-network-directory .an-links{grid-template-columns:repeat(3,minmax(0,1fr))}#atawi-network-directory .an-core{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){#atawi-network-directory{padding:18px 16px}#atawi-network-directory .an-links{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:359px){#atawi-network-directory .an-links{grid-template-columns:1fr}}
@media(max-width:560px){#atawi-network-directory .an-links.an-core{grid-template-columns:1fr}}
#atawi-network-directory .an-guide{display:block;position:static;text-align:left;margin:0 0 14px;padding:0 0 8px;border-bottom:1px solid #cbd6da;background:none;color:inherit;width:100%}
#atawi-network-directory .an-guide h1{margin:0 0 12px;padding:0;font-size:1.3em;line-height:1.5;color:inherit;text-align:left;background:none}
#atawi-network-directory .an-guide a{display:inline-block;padding:5px 0;background:none;color:#174b70;text-decoration:underline;font:inherit;white-space:normal;max-width:100%}
@media print{#atawi-network-directory{display:none}}
`;
// Visible local reading paths. Only the home page, selected public guides and index participate.
const localGuide = {
  "q": "磐田市のごみ収集日はどこで分かる？",
  "a": "自治会名から収集日を検索できます。引っ越したばかりの方は、暮らしのカレンダーと証明書の取得方法もあわせて確認できます。",
  "refs": [
    [
      "/kurashi-calendar/",
      "磐田市の暮らしカレンダー"
    ],
    [
      "/life/start-living/garbage-sorting-calendar/",
      "自治会別のごみ収集日"
    ],
    [
      "/life/start-living/certificates/",
      "住民票などの証明書"
    ]
  ]
};
function guideIndex(path) {
  return localGuide.refs.findIndex(([href])=>href.replace(/\/$/, "") === path.replace(/\/$/, ""));
}
function readingGuide(path, dedicated) {
  const active = guideIndex(path);
  if (!dedicated && path !== "/" && active < 0) return "";
  const tag = dedicated ? "h1" : "h2";
  const links = localGuide.refs.filter((_, n)=>n!==active).map(([href,label])=>`<a href="${esc(href)}">${esc(label)}</a>`).join("　");
  const data = dedicated ? '<script type="application/ld+json">{"@context":"https://schema.org","@type":"ItemList","name":"磐田市のごみ収集日はどこで分かる？","itemListElement":[{"@type":"ListItem","position":1,"name":"磐田市の暮らしカレンダー","url":"https://iwata.enshu-lifehack.com/kurashi-calendar/"},{"@type":"ListItem","position":2,"name":"自治会別のごみ収集日","url":"https://iwata.enshu-lifehack.com/life/start-living/garbage-sorting-calendar/"},{"@type":"ListItem","position":3,"name":"住民票などの証明書","url":"https://iwata.enshu-lifehack.com/life/start-living/certificates/"}]}</script>' : "";
  return `<nav class="an-guide" aria-label="このサイトの読み方"><${tag}>${esc(localGuide.q)}</${tag}><p>${esc(localGuide.a)}</p><p>${links}</p></nav>${data}`;
}
export function renderDirectory(directory = snapshot, {expanded = false, home = false, path = '/'} = {}) {
  validateDirectory(directory);
  const total = directory.groups.reduce((n,g)=>n+g.sites.length,0);
  // Keep the existing directory order. Attribute only the family-home link.
  function siteLink(site) {
    if (site.id !== 'atawi-fudosan') return `<li><a href="${esc(site.url)}" data-network-site="${esc(site.id)}">${esc(site.name)}</a></li>`;
    const target = new URL(site.url);
    for (const [key,value] of new URLSearchParams('utm_source=iwata-lifehack&utm_medium=referral&utm_campaign=jikka_karte&utm_content=' + (home ? 'directory' : 'footer'))) target.searchParams.set(key,value);
    const href = target.href;
    return `<li><a href="${esc(href)}" data-network-site="atawi-fudosan" data-track-click="fudosan_transition"><span>磐田の実家を売るか、残すか<br>無料の実家カルテを見る <small>（${esc(site.name)}）</small></span></a></li>`;
  }
  const list = group => `<ul class="an-links${group.key === 'core' ? ' an-core' : ''}">` + group.sites.map(siteLink).join('') + '</ul>';
  const core = directory.groups.filter(g=>g.key==='core').map(list).join('');
  const groups = directory.groups.filter(g=>g.key!=='core').map(g=>`<section aria-label="${esc(g.title)}"><h3>${esc(g.title)}</h3>${list(g)}</section>`).join('');
  return `<section id="atawi-network-directory" data-network-version="${VERSION}" data-directory-source="${directory === snapshot ? 'local' : 'dashboard'}" aria-label="運営サイトの総合案内">${readingGuide(path,home)}<h2>運営サイト・ツール一覧</h2><p class="an-count">全${total}件のサイト・ツールを、同じ一覧から探せます。</p>${core}<details${expanded?' open':''}><summary>全サイト・ツールを見る（${total}件）</summary>${groups}</details><p><a class="an-index" href="${home?'/':PATH}">${home?'このサイトのトップへ戻る':'一覧を専用ページで開く'}</a></p></section>`;
}
let cached = snapshot, expires = 0;
export async function currentDirectory(ctx, {fetcher = fetch, now = Date.now()} = {}) {
  if (now < expires) return cached;
  // Do not share outstanding fetches between Worker request contexts.
  try {
    const response = await fetcher(SOURCE, {
      signal:AbortSignal.timeout(3000), headers:{accept:'application/json'},
      credentials:'omit', referrerPolicy:'no-referrer'
    });
    if (!response.ok) throw Error('Directory unavailable');
    const fresh = validateDirectory(await response.json());
    if (now >= expires) {
      cached = fresh;
      expires = now + 300000;
    }
  } catch {
    if (now >= expires) expires = now + 30000;
  }
  return cached;
}
export function privatePath(path) {
  return /^\/(?:api|admin|_admin|staff|preview|_preview|editorial-preview|editorial-edit|editor|login|auth|private|internal)(?:\/|$)/i.test(path);
}
export function directoryResponse(request, directory = snapshot) {
  const url = new URL(request.url);
  if (url.pathname === CSS_PATH) return new Response(CSS,{headers:{'Content-Type':'text/css; charset=utf-8','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'}});
  if (url.pathname === PATH || url.pathname === PATH.slice(0,-1)) {
    const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(localGuide.q)}｜磐田ライフハック｜運営サイト一覧</title><meta name="description" content="${esc(localGuide.a)} 運営サイト一覧も掲載しています。"><link rel="canonical" href="${esc(url.origin+PATH)}"><link rel="stylesheet" href="${CSS_PATH}"><style>body{margin:0;background:#f3f6f8}</style></head><body><main>${renderDirectory(directory,{expanded:true,home:true})}</main></body></html>`;
    return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
  }
  return null;
}
// The complete directory replaces legacy related-site lists; local navigation and legal text stay.
export const LEGACY_DIRECTORY_SELECTORS = ["nav.fgo-managed-footer__section", ".fgo-managed-footer__common", ".fgo-services__services", ".fgo-services__tools", ".service-footer__services", ".service-footer__tools", "footer nav.lifework", "footer .album-promos", "footer .sister-links", "footer p.sister", "footer .footer-network", "footer nav[aria-label=\"フッター：関連サイト\"]", "footer nav[aria-label=\"関連サイト\"]", "footer .property-guide", "footer .f-row:nth-child(4)", "footer nav[aria-label=\"会社・関連サイト\"]"];
function legacyFooterRewriter(rewriter, directory) {
  const roots = new Set(directory.groups.flatMap(g=>g.sites).map(s=>new URL(s.url).hostname));
  for (const selector of LEGACY_DIRECTORY_SELECTORS) rewriter.on(selector,{element(el){el.remove();}});
  rewriter.on('.fgo-managed-footer__kicker',{element(el){el.setInnerContent('運営情報');}});
  rewriter.on('.fgo-managed-footer__grid',{element(el){el.setAttribute('style',(el.getAttribute('style')||'')+';display:block');}});
  rewriter.on('.fgo-managed-footer__note',{element(el){el.setInnerContent('Copyright 大石ひろゆき / 富士ヶ丘サービス');}});
  rewriter.on('footer a[href], .footer-wrap a[href], .fgo-managed-footer a[href]',{element(el){
    if (el.getAttribute('data-network-site')) return;
    try {
      const u = new URL(el.getAttribute('href'));
      // Keep profile/source/detail links and all internal menus. Only duplicated site-root links become plain attribution text.
      if (roots.has(u.hostname) && u.pathname === '/') el.removeAndKeepContent();
    } catch { /* Relative local links and telephone links are unchanged. */ }
  }});
  return rewriter;
}

export async function withNetwork(context, next) {
  const request = context.request;
  const path = new URL(request.url).pathname;
  if (!['GET','HEAD'].includes(request.method) || privatePath(path)) return next();
  if (path!==CSS_PATH && /\.(?:js|mjs|css|json|xml|txt|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|mp[34]|pdf|zip)$/i.test(path)) return next();
  if (path === CSS_PATH) return directoryResponse(request);
  if (path === PATH || path === PATH.slice(0,-1)) return directoryResponse(request, await currentDirectory(context));
  const refresh = currentDirectory(context);
  const directory = cached;
  const response = await next();
  if (request.method!=='GET' || response.status!==200 || !response.headers.get('content-type')?.includes('text/html')) return response;
  if (typeof HTMLRewriter==='undefined') return response;
  let present = false;
  // Supply the site's home icons only when the page has no icon of that kind.
  let hasIcon = false;
  const result = legacyFooterRewriter(new HTMLRewriter(), directory)
    .on('head link[rel]', {element(link) {
      if (!link.getAttribute('href')?.trim()) return;
      const rel = link.getAttribute('rel').toLowerCase().split(/\s+/);
      if (rel.includes('icon')) hasIcon = true;
    }})
    .on('head', {element(head) {
      head.onEndTag(end => {
        if (!hasIcon) end.before('<link rel="icon" href="/favicon.svg" type="image/svg+xml">', {html:true});
      });
    }})
    .on('#atawi-network-directory',{element(){present=true;}})
    .on('head',{element(el){el.append(`<link rel="stylesheet" href="${CSS_PATH}">`,{html:true});}})
    .on('footer a[href]',{element(el){
      const href = el.getAttribute('href');
      if (/^https:\/\/music\.atawi\.link\//.test(href)) el.setAttribute('href',href.replace('music.atawi.link','atawimusic.link'));
      if (/^https:\/\/banban\.atawi\.link\//.test(href)) el.setAttribute('href',href.replace('banban.atawi.link','bannan.atawi.link'));
    }})
    .on('body',{element(el){el.onEndTag(async tag=>{if(!present)tag.before(renderDirectory(await refresh,{path}),{html:true});});}})
    .transform(response);
  const headers = new Headers(result.headers);
  headers.delete('Content-Length');headers.delete('ETag');
  return new Response(result.body,{status:result.status,statusText:result.statusText,headers});
}
