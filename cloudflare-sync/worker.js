/**
 * Agent Hub — Cloudflare Sync Worker (v1.2.0)
 * Zero-dependency Cloudflare Worker with a single KV binding: AGENT_HUB_KV
 *
 * Endpoints:
 *   GET  /health -> { ok: true, service: "agent-hub-sync", version: "1.2.0" }
 *   GET  /state  -> returns the stored JSON state (requires Bearer token)
 *   PUT  /state  -> validates JSON + size limit and saves state with updated_at (requires Bearer token)
 *
 * Required environment:
 *   SYNC_TOKEN  — secret string (wrangler secret put SYNC_TOKEN)
 *   AGENT_HUB_KV — KV namespace binding (wrangler.toml)
 * Optional environment:
 *   ALLOWED_ORIGIN — CORS origin (defaults to "*")
 */

const SERVICE = "agent-hub-sync";
const VERSION = "1.2.0";
const STATE_KEY = "state";
const MAX_STATE_BYTES = 512 * 1024; // 512 KB

function corsHeaders(env) {
  const configured = env && typeof env.ALLOWED_ORIGIN === "string" ? env.ALLOWED_ORIGIN.trim() : "";
  return {
    "Access-Control-Allow-Origin": configured || "*",
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function jsonResponse(data, status, env, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(
      {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store"
      },
      corsHeaders(env),
      extraHeaders || {}
    )
  });
}

function emptyResponse(env) {
  return new Response(null, { status: 204, headers: corsHeaders(env) });
}

async function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b))
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) diff |= bytesA[i] ^ bytesB[i];
  return diff === 0;
}

async function isAuthorized(request, env) {
  const configured = typeof env.SYNC_TOKEN === "string" ? env.SYNC_TOKEN.trim() : "";
  if (!configured) return false;
  const header = request.headers.get("Authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  return safeEqual(match[1].trim(), configured);
}

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (request.method === "OPTIONS") {
    return emptyResponse(env);
  }

  if (request.method === "GET" && path === "/health") {
    return jsonResponse({ ok: true, service: SERVICE, version: VERSION }, 200, env);
  }

  if (path === "/state") {
    if (request.method !== "GET" && request.method !== "PUT") {
      return jsonResponse({ ok: false, error: "method_not_allowed" }, 405, env, { Allow: "GET, PUT, OPTIONS" });
    }

    const configuredToken = typeof env.SYNC_TOKEN === "string" ? env.SYNC_TOKEN.trim() : "";
    if (!configuredToken) {
      return jsonResponse({ ok: false, error: "sync_token_not_configured" }, 500, env);
    }

    const authorized = await isAuthorized(request, env);
    if (!authorized) {
      return jsonResponse({ ok: false, error: "unauthorized" }, 401, env, { "WWW-Authenticate": "Bearer" });
    }

    if (!env.AGENT_HUB_KV) {
      return jsonResponse({ ok: false, error: "kv_binding_missing" }, 500, env);
    }

    if (request.method === "GET") {
      const raw = await env.AGENT_HUB_KV.get(STATE_KEY);
      if (raw === null || raw === undefined) {
        return jsonResponse({ ok: false, error: "no_state" }, 404, env);
      }
      let state;
      try {
        state = JSON.parse(raw);
      } catch (_) {
        return jsonResponse({ ok: false, error: "corrupted_state" }, 500, env);
      }
      return jsonResponse(state, 200, env);
    }

    // PUT /state
    const encoder = new TextEncoder();
    const lengthHeader = Number(request.headers.get("Content-Length") || 0);
    if (lengthHeader && lengthHeader > MAX_STATE_BYTES) {
      return jsonResponse({ ok: false, error: "payload_too_large", max_bytes: MAX_STATE_BYTES }, 413, env);
    }

    let text;
    try {
      text = await request.text();
    } catch (_) {
      return jsonResponse({ ok: false, error: "unreadable_body" }, 400, env);
    }

    const rawBytes = encoder.encode(text).length;
    if (rawBytes === 0) {
      return jsonResponse({ ok: false, error: "empty_body" }, 400, env);
    }
    if (rawBytes > MAX_STATE_BYTES) {
      return jsonResponse({ ok: false, error: "payload_too_large", max_bytes: MAX_STATE_BYTES }, 413, env);
    }

    let state;
    try {
      state = JSON.parse(text);
    } catch (_) {
      return jsonResponse({ ok: false, error: "invalid_json" }, 400, env);
    }

    if (!state || typeof state !== "object" || Array.isArray(state)) {
      return jsonResponse({ ok: false, error: "state_must_be_object" }, 400, env);
    }

    const updated_at = new Date().toISOString();
    const saved = Object.assign({}, state, { updated_at });
    const serialized = JSON.stringify(saved);
    const savedBytes = encoder.encode(serialized).length;
    if (savedBytes > MAX_STATE_BYTES) {
      return jsonResponse({ ok: false, error: "payload_too_large", max_bytes: MAX_STATE_BYTES }, 413, env);
    }

    await env.AGENT_HUB_KV.put(STATE_KEY, serialized);
    return jsonResponse({ ok: true, updated_at, bytes: savedBytes }, 200, env);
  }

  return jsonResponse({ ok: false, error: "not_found" }, 404, env);
}

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env || {});
    } catch (_) {
      return jsonResponse({ ok: false, error: "internal_error" }, 500, env || {});
    }
  }
};
