// Photo-real try-on proxy for the live try-on demo.
// Holds the fal.ai key (secret FAL_KEY) so it never reaches the browser, and
// limits use so nobody can run up the bill: only the demo's own origin,
// small images only, a per-visitor daily cap and an overall daily cap.

const MODEL_URL = 'https://fal.run/fal-ai/fashn/tryon/v1.6';
const MAX_BODY_BYTES = 3_000_000; // two ~800px JPEG/PNG data URIs fit easily
const CATEGORIES = new Set(['tops', 'bottoms', 'one-pieces', 'auto']);
const PHOTO_TYPES = new Set(['auto', 'model', 'flat-lay']);

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin);
  return {
    ok,
    headers: {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    },
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {status, headers: {...headers, 'Content-Type': 'application/json'}});
}

function today() { return new Date().toISOString().slice(0, 10); }

async function bump(env, key, limit) {
  // KV is eventually consistent, so the cap can be overshot by a request or two. Fine for a demo.
  const n = parseInt(await env.TRYON_KV.get(key) || '0', 10);
  if (n >= limit) return false;
  await env.TRYON_KV.put(key, String(n + 1), {expirationTtl: 60 * 60 * 36});
  return true;
}

async function refund(env, keys) {
  // A failed generation should not use up the visitor's try-ons.
  for (const key of keys) {
    const n = parseInt(await env.TRYON_KV.get(key) || '0', 10);
    if (n > 0) await env.TRYON_KV.put(key, String(n - 1), {expirationTtl: 60 * 60 * 36});
  }
}

function isImageDataUri(s) {
  return typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s.slice(0, 64) + 'A') && s.length < MAX_BODY_BYTES;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const c = cors(origin, env);

    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: c.headers});

    if (request.method === 'GET' && url.pathname === '/status') {
      // Lets the page show whether photo-real mode is switched on, without spending anything.
      return json({enabled: Boolean(env.FAL_KEY), daily_cap: Number(env.DAILY_CAP || 40)}, 200, c.headers);
    }

    if (request.method !== 'POST' || url.pathname !== '/tryon') return json({error: 'Not found'}, 404, c.headers);
    if (!c.ok) return json({error: 'This endpoint only serves the try-on demo page.'}, 403, c.headers);
    if (!env.FAL_KEY) return json({error: 'Photo-real mode is not switched on yet.'}, 503, c.headers);

    const len = Number(request.headers.get('Content-Length') || '0');
    if (!len || len > MAX_BODY_BYTES) return json({error: 'Images are too large. Please try a smaller photo.'}, 413, c.headers);

    let input;
    try { input = await request.json(); } catch { return json({error: 'Bad request.'}, 400, c.headers); }
    if (!isImageDataUri(input.model_image) || !isImageDataUri(input.garment_image)) {
      return json({error: 'Send a person photo and a garment image.'}, 400, c.headers);
    }
    const category = CATEGORIES.has(input.category) ? input.category : 'auto';
    const photoType = PHOTO_TYPES.has(input.garment_photo_type) ? input.garment_photo_type : 'auto';

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const day = today();
    const ipKey = `ip:${day}:${ip}`, allKey = `all:${day}`;
    if (!(await bump(env, ipKey, Number(env.PER_IP_CAP || 5)))) {
      return json({error: 'You have used today\'s photo-real try-ons. Please come back tomorrow, or message Harikant for a full demo.'}, 429, c.headers);
    }
    if (!(await bump(env, allKey, Number(env.DAILY_CAP || 40)))) {
      await refund(env, [ipKey]);
      return json({error: 'Photo-real mode is busy today. Please try again tomorrow, or message Harikant for a full demo.'}, 429, c.headers);
    }

    const started = Date.now();
    let res;
    try {
      res = await fetch(MODEL_URL, {
      method: 'POST',
      headers: {'Authorization': `Key ${env.FAL_KEY}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({
        model_image: input.model_image,
        garment_image: input.garment_image,
        category,
        garment_photo_type: photoType,
        mode: 'balanced',
        num_samples: 1,
        output_format: 'jpeg',
        moderation_level: 'conservative',
        sync_mode: true, // result comes back inline and is not kept in the provider's request history
      }),
      });
    } catch (e) {
      await refund(env, [ipKey, allKey]);
      return json({error: 'The AI service could not be reached. Please try again.'}, 502, c.headers);
    }
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      console.log('fal error', res.status, detail);
      await refund(env, [ipKey, allKey]);
      return json({error: 'The AI could not make this image. Try a clearer, front-facing photo.'}, 502, c.headers);
    }
    const out = await res.json();
    const image = out && out.images && out.images[0] && out.images[0].url;
    if (!image) { await refund(env, [ipKey, allKey]); return json({error: 'The AI returned no image. Please try again.'}, 502, c.headers); }
    return json({image, ms: Date.now() - started}, 200, c.headers);
  },
};
