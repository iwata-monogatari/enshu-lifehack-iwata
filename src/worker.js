// 磐田ライフハック Worker本体。
// 静的アセット配信は env.ASSETS に委譲し、/api/search-log のみ自前処理する。
// Phase 0(計測基盤): 検索クエリと0件ヒットをWorkers Analytics Engineへ記録する。

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

async function handleSearchLog(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: corsHeaders() });
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return new Response("Bad Request", { status: 400, headers: corsHeaders() });
  }

  const query = String(body.query || "").slice(0, 100);
  const hits = Number.isFinite(body.hits) ? body.hits : -1;
  const path = String(body.path || "").slice(0, 200);

  if (!query) {
    return new Response("Bad Request", { status: 400, headers: corsHeaders() });
  }

  if (env.SEARCH_LOGS) {
    env.SEARCH_LOGS.writeDataPoint({
      blobs: [query, path],
      doubles: [hits],
      indexes: [hits === 0 ? "zero_hit" : "hit"],
    });
  }

  return new Response(null, { status: 204, headers: corsHeaders() });
}

// End dates are inclusive in Japan. Only dated guides need the extra HTML pass.
const datedPages = new Set([
  '/', '/kurashi-calendar/', '/life/start-living/garbage-sorting-calendar/',
  '/life/play-out/jubilo-niigata-20261213/',
  '/life/work-life/start-business/iwata-food-symphony-2026/',
]);

export function japanDate(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10);
}

export function applyDates(response, today = japanDate()) {
  const rewritten = new HTMLRewriter()
    .on('[data-iwata-until]', { element(el) {
      if (el.getAttribute('data-iwata-until') < today) el.remove();
    }})
    .on('[data-iwata-after]', { element(el) {
      if (el.getAttribute('data-iwata-after') < today) el.removeAttribute('hidden');
      else el.remove();
    }})
    .transform(response);
  const headers = new Headers(rewritten.headers);
  for (const key of ['etag','last-modified','content-length']) headers.delete(key);
  headers.set('cache-control', 'no-cache');
  return new Response(rewritten.body, { status: rewritten.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/search-log") {
      return handleSearchLog(request, env);
    }
    if (request.method !== 'GET' || !datedPages.has(url.pathname)) return env.ASSETS.fetch(request);
    // The static file can be unchanged even when today's notices have changed.
    const headers = new Headers(request.headers);
    headers.delete('if-none-match');
    headers.delete('if-modified-since');
    const response = await env.ASSETS.fetch(new Request(request, { headers }));
    if (response.status !== 200 || !response.headers.get('content-type')?.includes('text/html')) return response;
    return applyDates(response);
  },
};
