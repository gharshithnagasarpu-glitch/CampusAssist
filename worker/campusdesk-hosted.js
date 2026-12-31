import { buildCampusDeskPrompt, TRIAGE_PROMPT_VERSION } from '../react-app/server/campusdesk-prompt.js';
import { CAMPUS_SERVICES, HOSTEL_BLOCKS, CAMPUS_NOTICES, CAMPUS_EVENTS } from '../react-app/src/data/iithData.js';
import { isClearlyOutOfScope, runOfflineTriage } from '../react-app/src/lib/triageEngine.js';
import transport from '../community/transport.json';
import assets from './campusdesk-assets.generated.js';

const json = (value, status = 200) => Response.json(value, { status });
const guestAvailabilityCsv = 'https://docs.google.com/spreadsheets/d/1StBqv0qma0k7a69bDPoYXogcGIPvwwmEFi9IXJmX--w/export?format=csv&gid=0&range=A3%3AB';

// The official sheet publishes only these two fields of interest in columns A and B.
function guestAvailabilityRows(csv) {
  const [header,...rows]=csv.trim().split(/\r?\n/);
  if(!/^"?Date"?\s*,\s*"?Availability"?$/i.test(header.replace(/^\uFEFF/,'')))throw new Error('Guest sheet format changed.');
  const dates=new Map();
  for(const row of rows){
    const match=row.match(/^"?([0-9]{1,2})\/([0-9]{1,2})\/([0-9]{4})"?\s*,\s*"?\s*(Available|Not Available)\s*"?\s*$/i);
    if(!match)continue;
    const [,day,month,year,value]=match;
    const date=[year,month.padStart(2,'0'),day.padStart(2,'0')].join('-');
    if(!validGuestAvailabilityDate(date))continue;
    const status=value.toLowerCase()==='available'?'available':'unavailable';
    dates.set(date,dates.has(date)&&dates.get(date)!==status?null:status);
  }
  return dates;
}

function validGuestAvailabilityDate(date) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return false;
  const parsed=new Date(date+'T00:00:00Z');
  return Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===date;
}

async function guestAvailability(request, url) {
  const date = url.searchParams.get('date');
  if (!validGuestAvailabilityDate(date)) return json({ error: 'Enter a valid check-in date.' }, 400);
  try {
    const response = await fetch(guestAvailabilityCsv, { signal: AbortSignal.timeout(8000) });
    if (!response.ok || !response.headers.get('Content-Type')?.startsWith('text/csv')) {
      throw new Error('Guest sheet unavailable.');
    }
    const dates = guestAvailabilityRows(await response.text());
    return json({ date, status: dates.get(date) || 'not-listed', checkedAt: new Date().toISOString() });
  } catch {
    return json({ date, status: 'unverified' }, 503);
  }
}

async function transportResponse(env, requestUrl, forceRefresh) {
  let tracker = {
    vehicle: env.BUS_VEHICLE || transport.vehicle,
    url: env.BUS_TRACKER_URL || transport.url,
    starts: env.BUS_TRACKER_STARTS || transport.starts,
    expires: env.BUS_TRACKER_EXPIRES || transport.expires,
  };
  let source = env.BUS_TRACKER_URL ? 'env' : 'site';
  if (!env.BUS_TRACKER_URL && env.UPSTREAM_CAMPUSDESK_URL) {
    try {
      const upstream = new URL('/api/transport', env.UPSTREAM_CAMPUSDESK_URL);
      if (upstream.protocol === 'https:' && upstream.origin !== requestUrl.origin) {
        if (forceRefresh) upstream.searchParams.set('refresh', '1');
        const response = await fetch(upstream, { signal: AbortSignal.timeout(4000) });
        const data = response.ok ? await response.json() : null;
        if (data && typeof data.vehicle === 'string' && data.url) {
          tracker = data;
          source = 'upstream';
        }
      }
    } catch {
      // Keep the last configured tracker and its expiry.
    }
  }
  const now = Date.now();
  const routeStatus = (item, id, label) => {
    const start = Date.parse(item?.starts);
    const end = Date.parse(item?.expires);
    const valid = typeof item?.url === 'string' &&
      /^https:\/\/go\.fleetx\.io\/FLTXPL\/[A-Za-z0-9_-]+$/.test(item.url) &&
      Number.isFinite(start) && Number.isFinite(end) && start < end;
    const isLive = valid && now >= start && now < end;
    return { id, label, available: valid, vehicle: item?.vehicle || null,
      starts: item?.starts || null, expires: item?.expires || null,
      url: isLive ? item.url : null, isLive };
  };
  const patancheru = routeStatus(tracker, 'patancheru', 'Patancheru Bus');
  const miyapur = routeStatus(transport.miyapur, 'miyapur', 'Miyapur Bus');
  return {
    ...patancheru, source, routes: [patancheru, miyapur],
    timetableUrl: 'https://iith.ac.in/bus_schedule/', checkedAt: new Date(now).toISOString(),
  };
}

function makeSessionCookie(value, maxAge) {
  return `campusdesk_session=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

async function readJsonBody(request, limit = 128 * 1024) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new Error('Expected application/json.');
  }
  const reader = request.body?.getReader();
  if (!reader) return {};
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error('Request body too large.');
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch {
    throw new Error('Invalid or oversized JSON payload.');
  }
}

async function handleApi(request, env, reqUrl) {
  const req = { method: request.method, headers: Object.fromEntries(request.headers) };
  let reply;
  const res = {};
  const sendJson = (_req, _res, status, data, headers = {}) => {
    reply = Response.json(data, {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
    });
  };
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { Allow: 'GET, POST, OPTIONS' } });
  }
  if (request.method === 'POST') {
    const origin = request.headers.get('origin');
    const authorized = (env.ALLOWED_ORIGINS || reqUrl.origin).split(',').map((item) => item.trim());
    if ((origin && !authorized.includes(origin)) || request.headers.get('sec-fetch-site') === 'cross-site') {
      return json({ error: 'Origin is not allowed.' }, 403);
    }
  }
  await (async () => {
    const GEMINI_MODEL = (env.GEMINI_MODEL || 'gemini-2.5-flash-lite').trim();
    const DEFAULT_GOOGLE_CLIENT_ID =
      '128123899125-nvmighq4jsifp9svt0pp5koieelfhl9j.apps.googleusercontent.com';
    const GEMINI_API_REVISION = (env.GEMINI_API_REVISION || '2026-05-20').trim();
    const ALLOWED_GOOGLE_DOMAINS = (env.ALLOWED_GOOGLE_DOMAINS || 'iith.ac.in')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    const ALLOWED_ORIGINS = (env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);
    const GEMINI_FALLBACK_MODEL = (env.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash').trim();
    const DAILY_BUDGET_MAX = Math.max(1, Math.floor(Number(env.AI_DAILY_BUDGET_MAX) || 900));
    const TRIAGE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

    function currentUtcDay() {
      return new Date().toISOString().slice(0, 10);
    }

    async function acquireDailyGeminiAttempt() {
      const result = await env.DB.prepare(
        'INSERT INTO campusdesk_ai_daily_budget (day_utc, attempts) VALUES (?, 1) ' +
        'ON CONFLICT(day_utc) DO UPDATE SET attempts = attempts + 1 WHERE attempts < ?'
      ).bind(currentUtcDay(), DAILY_BUDGET_MAX).run();
      if (!result.meta.changes) {
        const error = new Error('Campus Assistant daily Gemini limit reached.');
        error.code = 'DAILY_GEMINI_BUDGET';
        throw error;
      }
    }

    async function triageCacheKey(query, blockId) {
      const normalized = query.normalize('NFC').toLowerCase().replace(/\s+/gu, ' ').trim();
      const key = JSON.stringify([TRIAGE_PROMPT_VERSION, GEMINI_MODEL, GEMINI_FALLBACK_MODEL, blockId, normalized]);
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
      return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    }

    async function rememberTriage(key, value) {
      const now = Date.now();
      await env.DB.batch([
        env.DB.prepare('DELETE FROM campusdesk_ai_cache WHERE expires <= ?').bind(now),
        env.DB.prepare(
          'INSERT INTO campusdesk_ai_cache (cache_key, response_json, expires) VALUES (?, ?, ?) ' +
          'ON CONFLICT(cache_key) DO UPDATE SET response_json = excluded.response_json, expires = excluded.expires'
        ).bind(key, JSON.stringify(value), now + TRIAGE_CACHE_TTL_MS),
      ]);
    }

    const INTERACTIONS_URL =
      env.GEMINI_INTERACTIONS_URL ||
      'https://generativelanguage.googleapis.com/v1beta/interactions';
    const BUS_TIMETABLE_URL = 'https://iith.ac.in/bus_schedule/';
    const GUEST_SHEET_URL =
      'https://docs.google.com/spreadsheets/d/1StBqv0qma0k7a69bDPoYXogcGIPvwwmEFi9IXJmX--w/edit?gid=0';
    const GUEST_FORM_URL = 'https://forms.gle/S7PwY6UdPfjZTJtD7';
    const SESSION_COOKIE_NAME = 'campusdesk_session';
    const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
    const RATE_LIMIT_MAX = Math.max(1, Number(env.AI_RATE_LIMIT_MAX) || 15);
    const RATE_LIMIT_WINDOW_MS = Math.max(1000, Number(env.AI_RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000);

    const VALID_SERVICE_IDS = new Set(CAMPUS_SERVICES.map((s) => s.id));
    const VALID_BLOCK_IDS = new Set(HOSTEL_BLOCKS.map((b) => b.id));
    const VALID_STATUSES = new Set(['in_scope', 'out_of_scope', 'needs_clarification']);

    const TRIAGE_RESPONSE_SCHEMA = {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['in_scope', 'out_of_scope', 'needs_clarification'],
        },
        serviceIds: {
          type: 'array',
          items: { type: 'string' },
        },
        blockId: {
          type: 'string',
        },
      },
      required: ['status', 'serviceIds'],
    };

    function parseJsonStrict(rawText) {
      if (!rawText || typeof rawText !== 'string') return null;
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      try {
        return JSON.parse(cleaned);
      } catch {
        const start = cleaned.indexOf('{');
        const end = cleaned.lastIndexOf('}');
        if (start >= 0 && end > start) {
          try {
            return JSON.parse(cleaned.slice(start, end + 1));
          } catch {
            return null;
          }
        }
        return null;
      }
    }

    function extractInteractionsText(payload) {
      if (!payload || typeof payload !== 'object') return '';

      if (Array.isArray(payload.steps)) {
        for (let i = payload.steps.length - 1; i >= 0; i -= 1) {
          const step = payload.steps[i];
          if (Array.isArray(step?.content)) {
            const text = step.content
              .filter((part) => part?.type === 'text' && typeof part.text === 'string')
              .map((part) => part.text)
              .join('');
            if (text.trim()) return text;
          }
        }
      }

      if (Array.isArray(payload.outputs)) {
        for (let i = payload.outputs.length - 1; i >= 0; i -= 1) {
          const out = payload.outputs[i];
          if (typeof out?.text === 'string' && out.text.trim()) {
            return out.text;
          }
          if (Array.isArray(out?.content)) {
            const text = out.content
              .filter((p) => typeof p?.text === 'string')
              .map((p) => p.text)
              .join('');
            if (text.trim()) return text;
          }
        }
      }

      if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
        return payload.output_text;
      }

      return '';
    }

    function extractGenerateContentText(payload) {
      const parts = payload?.candidates?.[0]?.content?.parts;
      if (!Array.isArray(parts)) return '';
      return parts
        .filter((p) => typeof p?.text === 'string')
        .map((p) => p.text)
        .join('');
    }

    async function verifyGoogleIdToken(credential, expectedClientId) {
      const decode = (value) => {
        const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
        return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      };
      const [headerPart, payloadPart, signaturePart, ...extra] = credential.split('.');
      if (!headerPart || !payloadPart || !signaturePart || extra.length || credential.length > 16000) {
        throw new Error('Invalid Google ID token.');
      }
      const decoder = new TextDecoder();
      const header = JSON.parse(decoder.decode(decode(headerPart)));
      if (header.alg !== 'RS256' || typeof header.kid !== 'string') throw new Error('Invalid signing algorithm.');
      const response = await fetch('https://www.googleapis.com/oauth2/v3/certs', {
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) throw new Error('Google verification is temporarily unavailable.');
      const { keys } = await response.json();
      const jwk = keys.find((key) => key.kid === header.kid && key.kty === 'RSA');
      if (!jwk) throw new Error('Unknown Google signing key.');
      const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
      const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
      const signed = new TextEncoder().encode(headerPart + '.' + payloadPart);
      if (!(await crypto.subtle.verify(algorithm, key, decode(signaturePart), signed))) {
        throw new Error('Google ID token verification failed.');
      }
      const info = JSON.parse(decoder.decode(decode(payloadPart)));
      if (info.aud !== expectedClientId || (info.azp && info.azp !== expectedClientId)) {
        throw new Error('Google token audience does not match Campus Assistant Client ID.');
      }
      if (!['https://accounts.google.com', 'accounts.google.com'].includes(info.iss) ||
          !Number.isFinite(info.exp) || info.exp * 1000 <= Date.now() ||
          info.email_verified !== true || typeof info.sub !== 'string' || !info.sub ||
          typeof info.email !== 'string') {
        throw new Error('Invalid or expired Google user identity.');
      }
      const email = info.email.trim().toLowerCase();
      const domain = email.split('@')[1];
      const hostedDomain = typeof info.hd === 'string' ? info.hd.toLowerCase() : '';
      if (email.split('@').length !== 2 ||
          !ALLOWED_GOOGLE_DOMAINS.includes(domain) || !ALLOWED_GOOGLE_DOMAINS.includes(hostedDomain)) {
        const error = new Error('Please sign in with an eligible IIT Hyderabad Google account.');
        error.status = 403;
        throw error;
      }
      return {
        sub: info.sub,
        email,
        name: typeof info.name === 'string' ? info.name : email,
        picture: typeof info.picture === 'string' && info.picture.startsWith('https://') ? info.picture : '',
      };
    }

    async function verifyStudentGemini(body, user) {
      const token = typeof body.geminiAccessToken === 'string' ? body.geminiAccessToken : '';
      const project = typeof body.geminiProject === 'string' ? body.geminiProject.trim() : '';
      if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project) ||
          !/^[a-zA-Z0-9._~-]{20,4096}$/.test(token)) return null;
      const headers = { Authorization: 'Bearer ' + token };
      const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers, redirect: 'error', signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) return null;
      const identity = await response.json();
      if (identity.sub !== user.sub || identity.email_verified !== true ||
          identity.email?.toLowerCase() !== user.email) return null;
      return { ...headers, 'x-goog-user-project': project };
    }

    async function callGeminiTriage(credentials, query, selectedBlockId, studentProject = false) {
      const { systemInstruction, input } = buildCampusDeskPrompt(query, selectedBlockId);

      const useInteractions =
        !studentProject && (Boolean((env.GEMINI_INTERACTIONS_URL || '').trim()) ||
          env.GEMINI_API_MODE === 'interactions');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);

      try {
        const requestModel = async (model) => {
          if (controller.signal.aborted) throw controller.signal.reason;
          await acquireDailyGeminiAttempt();
          if (useInteractions) {
            return fetch(INTERACTIONS_URL, {
              method: 'POST',
              redirect: 'error',
              headers: {
                'Content-Type': 'application/json',
                ...credentials,
                'Api-Revision': GEMINI_API_REVISION,
              },
              signal: controller.signal,
              body: JSON.stringify({
                model,
                system_instruction: systemInstruction,
                input,
                generation_config: {
                  temperature: 0.1,
                },
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: TRIAGE_RESPONSE_SCHEMA,
                },
                store: false,
              }),
            });
          }
          const generateUrl =
            (!studentProject && (env.GEMINI_GENERATE_URL || '').trim()) ||
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

          return fetch(generateUrl, {
            method: 'POST',
            redirect: 'error',
            headers: {
              'Content-Type': 'application/json',
              ...credentials,
            },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemInstruction }],
              },
              contents: [
                {
                  role: 'user',
                  parts: [{ text: input }],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: 'application/json',
                responseSchema: TRIAGE_RESPONSE_SCHEMA,
              },
            }),
          });
        };

        let usedModel = GEMINI_MODEL;
        let response = await requestModel(usedModel);
        const explicitlyUnavailable = response.status === 400 &&
          /model.*(not supported|not available|not found|deprecated|not enabled)|(not supported|not found).*model/i.test(
            (await response.clone().json().catch(() => null))?.error?.message || ''
          );
        const customEndpoint = !useInteractions && !studentProject && Boolean(env.GEMINI_GENERATE_URL?.trim());
        if ((response.status === 404 || explicitlyUnavailable) && !customEndpoint &&
            GEMINI_FALLBACK_MODEL && GEMINI_FALLBACK_MODEL !== usedModel) {
          usedModel = GEMINI_FALLBACK_MODEL;
          response = await requestModel(usedModel);
        }
        if (!response.ok) {
          const error = new Error('Gemini upstream request failed.');
          error.status = response.status;
          throw error;
        }
        const payload = await response.json();
        const rawText = useInteractions ? extractInteractionsText(payload) : extractGenerateContentText(payload);

        const parsed = parseJsonStrict(rawText);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Unparseable JSON from Gemini API');
        }

        const rawIds = Array.isArray(parsed.serviceIds) ? parsed.serviceIds : [];
        const validatedIds = [];
        const seen = new Set();
        for (const id of rawIds) {
          if (typeof id === 'string' && VALID_SERVICE_IDS.has(id) && !seen.has(id)) {
            seen.add(id);
            validatedIds.push(id);
          }
        }

        let validatedStatus = VALID_STATUSES.has(parsed.status) ? parsed.status : 'needs_clarification';
        if (validatedStatus === 'in_scope' && validatedIds.length === 0) {
          validatedStatus = 'needs_clarification';
        }
        if (validatedStatus !== 'in_scope') {
          validatedIds.length = 0;
        }

        const validatedBlockId =
          typeof parsed.blockId === 'string' && VALID_BLOCK_IDS.has(parsed.blockId)
            ? parsed.blockId
            : null;

        return {
          model: usedModel,
          status: validatedStatus,
          serviceIds: validatedIds,
          blockId: validatedBlockId,
        };
      } finally {
        clearTimeout(timer);
      }
    }

    async function checkRateLimit(sub) {
        const now = Date.now();
        const cutoff = now - RATE_LIMIT_WINDOW_MS;
        const insert = env.DB.prepare(
          'INSERT INTO campusdesk_ai_usage (account, used_at) SELECT ?, ? WHERE ' +
          '(SELECT count(*) FROM campusdesk_ai_usage WHERE account = ? AND used_at > ?) < ?'
        ).bind(sub, now, sub, cutoff, RATE_LIMIT_MAX);
        const [, result] = await env.DB.batch([
          env.DB.prepare('DELETE FROM campusdesk_ai_usage WHERE used_at <= ?').bind(cutoff),
          insert,
        ]);
        if (result.meta.changes) return { allowed: true };
        const oldest = await env.DB.prepare(
          'SELECT min(used_at) AS ts FROM campusdesk_ai_usage WHERE account = ? AND used_at > ?'
        ).bind(sub, cutoff).first();
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(((oldest?.ts ?? now) + RATE_LIMIT_WINDOW_MS - now) / 1000)) };
      }
      const googleClientId = (
        env.GOOGLE_CLIENT_ID !== undefined
          ? env.GOOGLE_CLIENT_ID
          : DEFAULT_GOOGLE_CLIENT_ID
      ).trim();
      const geminiApiKey = (env.GEMINI_API_KEY || '').trim();
      const sid = req.headers.cookie?.match(/(?:^|;\s*)campusdesk_session=([0-9a-f]{64})(?:;|$)/)?.[1];
      const activeSession = sid && env.DB && ['/api/auth/session', '/api/auth/google', '/api/auth/logout', '/api/triage'].includes(reqUrl.pathname)
        ? await env.DB.prepare('SELECT sid, user_json FROM campusdesk_sessions WHERE sid = ? AND expires > ?')
            .bind(sid, Date.now()).first()
        : null;
      if (activeSession) activeSession.user = JSON.parse(activeSession.user_json);

      if (req.method === 'GET' && (reqUrl.pathname === '/api/health' || reqUrl.pathname === '/api/auth/session')) {
        sendJson(req, res, 200, {
          available: true,
          googleConfigured: Boolean(googleClientId),
          googleClientId,
          aiConfigured: Boolean(geminiApiKey && env.DB),
          hasServerKey: Boolean(geminiApiKey && env.DB),
          studentGeminiAvailable: Boolean(geminiApiKey && googleClientId && env.DB),
          fallbackModel: GEMINI_FALLBACK_MODEL,
          dailyBudgetMax: DAILY_BUDGET_MAX,
          model: GEMINI_MODEL,
          allowedDomains: ALLOWED_GOOGLE_DOMAINS,
          user: activeSession ? activeSession.user : null,
          rateLimit: {
            max: RATE_LIMIT_MAX,
            windowMs: RATE_LIMIT_WINDOW_MS,
          },
        });
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/api/auth/google') {
        if (!googleClientId || !env.DB) {
          sendJson(req, res, 503, { error: 'GOOGLE_CLIENT_ID is not configured on the backend.' });
          return;
        }

        let body;
        try {
          body = await readJsonBody(request);
        } catch (err) {
          sendJson(req, res, 400, { error: err.message });
          return;
        }

        const credential = typeof body?.credential === 'string' ? body.credential.trim() : '';
        if (!credential) {
          sendJson(req, res, 400, { error: 'Missing Google ID token credential.' });
          return;
        }

        try {
          const user = await verifyGoogleIdToken(credential, googleClientId);
          const newSid = Array.from(crypto.getRandomValues(new Uint8Array(32)),
            (byte) => byte.toString(16).padStart(2, '0')).join('');
          await env.DB.batch([
            env.DB.prepare('DELETE FROM campusdesk_sessions WHERE expires <= ? OR sid = ?').bind(Date.now(), sid || ''),
            env.DB.prepare('INSERT INTO campusdesk_sessions (sid, user_json, expires) VALUES (?, ?, ?)')
              .bind(newSid, JSON.stringify(user), Date.now() + SESSION_TTL_MS),
          ]);

          sendJson(
            req,
            res,
            200,
            { user },
            { 'Set-Cookie': makeSessionCookie(newSid, Math.floor(SESSION_TTL_MS / 1000), req) }
          );
        } catch (err) {
          sendJson(req, res, err?.status === 403 ? 403 : 401, {
            error: err?.status === 403 ? err.message : 'Google sign-in verification failed.',
          });
        }
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/api/auth/logout') {
        if (activeSession?.sid) {
          await env.DB.prepare('DELETE FROM campusdesk_sessions WHERE sid = ?').bind(activeSession.sid).run();
        }
        sendJson(
          req,
          res,
          200,
          { ok: true },
          { 'Set-Cookie': makeSessionCookie('', 0, req) }
        );
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/api/triage') {
        if (!activeSession) {
          sendJson(req, res, 401, { error: 'Sign in with Google to use AI Assist.', fallbackOffline: true });
          return;
        }

        let body;
        try {
          body = await readJsonBody(request);
        } catch (err) {
          sendJson(req, res, 400, { error: 'Invalid request body.' });
          return;
        }

        const query = typeof body?.query === 'string' ? body.query.trim() : '';
        const selectedBlockId = VALID_BLOCK_IDS.has(body?.selectedBlockId) ? body.selectedBlockId : 'vyasa';
        if (!query || query.length > 1500) {
          sendJson(req, res, 400, { error: 'query string (1-1500 chars) is required' });
          return;
        }

        // Backend scope & emergency guard BEFORE charging rate limit or calling Gemini
        if (isClearlyOutOfScope(query)) {
          sendJson(req, res, 200, {
            model: 'local-scope-guard',
            source: 'local',
            status: 'out_of_scope',
            serviceIds: [],
            blockId: null,
            rateLimitCharged: false,
          });
          return;
        }

        const localDecision = runOfflineTriage(query, selectedBlockId);
        if (localDecision.status === 'out_of_scope' && !localDecision.needsAiAssist) {
          sendJson(req, res, 200, {
            model: 'local-scope-guard',
            source: 'local',
            status: 'out_of_scope',
            serviceIds: [],
            blockId: null,
            rateLimitCharged: false,
          });
          return;
        }

        if (localDecision.hasEmergency) {
          sendJson(req, res, 200, {
            model: 'local-emergency-router',
            source: 'local',
            status: 'in_scope',
            serviceIds: localDecision.routes.map((r) => r.id),
            blockId: localDecision.explicitBlockId || null,
            rateLimitCharged: false,
          });
          return;
        }

        if (localDecision.status === 'in_scope' && localDecision.routes.length) {
          sendJson(req, res, 200, {
            model: 'local-router', source: 'local', status: 'in_scope',
            serviceIds: localDecision.routes.map((item) => item.id),
            blockId: localDecision.explicitBlockId || null, rateLimitCharged: false,
          });
          return;
        }

        if (body.aiAssistOptedIn !== true) {
          sendJson(req, res, 403, { error: 'Enable AI Assist to continue.', fallbackOffline: true });
          return;
        }

        const studentProject = body.geminiSource === 'student';
        if (!geminiApiKey) {
          sendJson(req, res, 503, {
            error: 'The hosted Gemini API key is not configured. Local routing remains available.',
            fallbackOffline: true,
          });
          return;
        }

        const campusOnlyQuery = localDecision.campusQuery || query;
        const cacheKey = await triageCacheKey(campusOnlyQuery, selectedBlockId);
        const cached = await env.DB.prepare(
          'SELECT response_json FROM campusdesk_ai_cache WHERE cache_key = ? AND expires > ?'
        ).bind(cacheKey, Date.now()).first();
        if (cached) {
          sendJson(req, res, 200, {
            ...JSON.parse(cached.response_json), cached: true, rateLimitCharged: false,
          });
          return;
        }

        const rateCheck = await checkRateLimit(activeSession.user.sub);
        if (!rateCheck.allowed) {
          sendJson(
            req,
            res,
            429,
            {
              error: `Rate limit reached (${RATE_LIMIT_MAX} AI requests per window). Using local routing.`,
              retryAfterSeconds: rateCheck.retryAfterSeconds,
              fallbackOffline: true,
            },
            { 'Retry-After': String(rateCheck.retryAfterSeconds) }
          );
          return;
        }

        try {
          const credentials = studentProject
            ? await verifyStudentGemini(body, activeSession.user)
            : { 'x-goog-api-key': geminiApiKey };
          if (!credentials) {
            sendJson(req, res, 403, {
              error: 'Reconnect Gemini with the IIT Hyderabad account you used to sign in.',
              fallbackOffline: true,
            });
            return;
          }
          const validated = await callGeminiTriage(credentials, campusOnlyQuery, selectedBlockId, studentProject);
          await rememberTriage(cacheKey, validated);
          sendJson(req, res, 200, { ...validated, cached: false });
        } catch (err) {
          if (err?.code === 'DAILY_GEMINI_BUDGET') {
            sendJson(req, res, 429, {
              error: 'The daily AI limit has been reached. Using local routing until the quota resets at midnight UTC.',
              budgetExhausted: true,
              fallbackOffline: true,
            });
            return;
          }
          console.warn(`[Campus Assistant AI] Upstream error status=${err?.status || 'network'}`);
          sendJson(req, res, 502, {
            error: studentProject
              ? 'Gemini could not run on your project. Check that the Gemini API is enabled and your account has permission to use the project.'
              : 'AI Assist is temporarily unavailable. Using verified local routing.',
            fallbackOffline: true,
          });
        }
        return;
      }

      if (req.method === 'GET' && reqUrl.pathname === '/api/transport') {
        const refreshParam = reqUrl.searchParams.get('refresh');
        const forceRefresh = refreshParam === '1' || refreshParam === 'true';
        const refreshed = await transportResponse(env, reqUrl, forceRefresh);
        sendJson(req, res, 200, refreshed);
        return;
      }

      if (req.method === 'GET' && reqUrl.pathname === '/api/guest-availability') {
        const response = await guestAvailability(request, reqUrl);
        const body = await response.json();
        const available = response.ok;
        sendJson(req, res, response.status === 400 ? 400 : 200, {
          ...body, available, status: available ? body.status : 'unknown',
          checkedAt: body.checkedAt || new Date().toISOString(),
          sheetUrl: GUEST_SHEET_URL, formUrl: GUEST_FORM_URL,
        });
        return;
      }

      if (req.method === 'POST' && reqUrl.pathname === '/api/contact-feedback') {
        let body;
        try {
          body = await readJsonBody(request);
        } catch (err) {
          sendJson(req, res, 400, { error: err.message });
          return;
        }

        const serviceId = typeof body?.serviceId === 'string' ? body.serviceId.trim().slice(0, 80) : '';
        const issue = typeof body?.issue === 'string' ? body.issue.trim() : '';
        if (!VALID_SERVICE_IDS.has(serviceId) || !issue || issue.length > 500) {
          sendJson(req, res, 400, { error: 'issue string (1-500 chars) is required' });
          return;
        }

        sendJson(req, res, 200, {
          ok: true,
          serviceId,
          receivedAt: new Date().toISOString(),
        });
        return;
      }

  })();
  return reply || json({ error: 'Not found' }, 404);
}

function decodeImage(encoded) {
  const data = atob(encoded);
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
  return bytes;
}

const noticeFeed = JSON.stringify({ notices: CAMPUS_NOTICES, events: CAMPUS_EVENTS });
// A new asset bundle changes the validator whenever the published listings change.
const feedVersion = '"' + Object.keys(assets).filter(path => path.endsWith('.js')).map(path => path.split('/').pop()).join('.') + '"';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/campus-notices' && request.method === 'GET') {
      const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', ETag: feedVersion };
      if (request.headers.get('If-None-Match') === feedVersion) {
        return new Response(null, { status: 304, headers });
      }
      return new Response(noticeFeed, { headers });
    }
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, url);
      } catch {
        return Response.json({ error: 'Campus Assistant backend is temporarily unavailable.', fallbackOffline: true }, {
          status: 503, headers: { 'Cache-Control': 'no-store' },
        });
      }
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
    const route = Object.hasOwn(assets, url.pathname) ? url.pathname : null;
    const entry = route ? assets[route] : (!url.pathname.startsWith('/assets/') && !url.pathname.split('/').at(-1).includes('.') ? assets['/'] : null);
    if (!entry) return new Response('Not found', { status: 404 });
    const [body, type, binary] = entry;
    const payload = request.method === 'HEAD' ? null
      : binary ? decodeImage(body) : body;
    return new Response(payload, {
      headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff',
        'Cache-Control': type.startsWith('text/html') || route?.startsWith('/case-study/') || route?.startsWith('/day-at-iith/') ? 'no-cache' : 'public, max-age=31536000, immutable' },
    });
  },
};
