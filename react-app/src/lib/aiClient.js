import { CAMPUS_SERVICES, HOSTEL_BLOCKS } from '../data/iithData.js';
import {
  buildRouteForService,
  CAMPUS_ONLY_MESSAGE,
  CLARIFICATION_QUESTION,
  isClearlyOutOfScope,
  runOfflineTriage,
  sortServiceIdsByPriority,
} from './triageEngine.js';

export const GEMINI_PRIMARY_MODEL = 'gemini-2.5-flash';

const GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const SERVICE_BY_ID = Object.fromEntries(CAMPUS_SERVICES.map((s) => [s.id, s]));

function getApiBase() {
  const raw = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_API_BASE : '';
  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
}

export async function fetchAuthSession() {
  const apiBase = getApiBase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${apiBase}/api/auth/session`, {
      method: 'GET',
      credentials: 'include',
      signal: controller.signal,
    });
    if (!res.ok) {
      return {
        available: false,
        googleConfigured: false,
        googleClientId: '',
        aiConfigured: false,
        user: null,
      };
    }
    const data = await res.json();
    return {
      available: Boolean(data?.available),
      googleConfigured: Boolean(data?.googleConfigured && data?.googleClientId),
      googleClientId: typeof data?.googleClientId === 'string' ? data.googleClientId : '',
      aiConfigured: Boolean(data?.aiConfigured),
      studentGeminiAvailable: Boolean(data?.studentGeminiAvailable),
      model: data?.model || GEMINI_PRIMARY_MODEL,
      user: data?.user || null,
    };
  } catch {
    return {
      available: false,
      googleConfigured: false,
      googleClientId: '',
      aiConfigured: false,
      user: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function checkProxyHealth(force = false) {
  return fetchAuthSession(force);
}

let gsiLoadPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser window.'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Identity Services.')),
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = GSI_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Could not load Google Sign-In script.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

const GEMINI_SCOPE = 'https://www.googleapis.com/auth/generative-language.retriever';
const PROJECTS_SCOPE = 'https://www.googleapis.com/auth/cloudplatformprojects.readonly';
let pendingStudentGemini = null;
let studentGemini = null;

export function clearStudentGemini() {
  pendingStudentGemini = null;
  studentGemini = null;
}

export function getStudentGemini(user) {
  if (!user?.sub || studentGemini?.sub !== user.sub) return null;
  return studentGemini;
}

async function listStudentProjects(token, user) {
  const headers = { Authorization: 'Bearer ' + token };
  const signal = AbortSignal.timeout(15000);
  const identityResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers, signal, redirect: 'error',
  });
  const identity = identityResponse.ok ? await identityResponse.json() : null;
  if (identity?.sub !== user.sub || identity.email_verified !== true) {
    throw new Error('Choose the same IIT Hyderabad Google account you used to sign in.');
  }

  const projects = new Map();
  const seenPages = new Set();
  const url = new URL('https://cloudresourcemanager.googleapis.com/v3/projects:search');
  let pageToken = '';
  do {
    if (seenPages.has(pageToken)) throw new Error('Google returned an incomplete project list. Try again.');
    seenPages.add(pageToken);
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, { headers, signal, redirect: 'error' });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      if (payload?.error?.details?.some((detail) => detail.reason === 'SERVICE_DISABLED')) {
        throw new Error('Cloud Resource Manager API is disabled for Campus Assistant. Ask the Campus Assistant maintainer to enable it.');
      }
      throw new Error('Google Cloud would not list your projects. Check your account’s project permissions and try again.');
    }
    const page = await response.json();
    for (const item of page.projects ?? []) {
      if (item.state !== 'ACTIVE' || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(item.projectId ?? '')) continue;
      projects.set(item.projectId, {
        id: item.projectId,
        label: typeof item.displayName === 'string' && item.displayName ? item.displayName : item.projectId,
      });
    }
    pageToken = page.nextPageToken || '';
  } while (pageToken);

  return [...projects.values()].sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
}

export function applyStudentGeminiProject(user, projectId) {
  const pending = pendingStudentGemini;
  if (!pending || pending.sub !== user?.sub || pending.expiresAt <= Date.now() ||
      !pending.projects.some((project) => project.id === projectId)) {
    throw new Error('Reconnect Gemini to choose an available project.');
  }
  studentGemini = { sub: pending.sub, token: pending.token, projectId, expiresAt: pending.expiresAt };
  pendingStudentGemini = null;
  return { projectId, expiresAt: studentGemini.expiresAt };
}

export function connectStudentGemini(clientId, user) {
  const oauth = window.google?.accounts?.oauth2;
  if (!oauth || !user?.sub) {
    return Promise.reject(new Error('Google authorization is unavailable. Reopen AI Assist and try again.'));
  }
  pendingStudentGemini = null;
  return new Promise((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: clientId,
      scope: `openid email ${GEMINI_SCOPE} ${PROJECTS_SCOPE}`,
      include_granted_scopes: false,
      login_hint: user.email,
      callback: async (result) => {
        if (!result?.access_token || !oauth.hasGrantedAllScopes(result, GEMINI_SCOPE, PROJECTS_SCOPE)) {
          reject(new Error('Allow Gemini access and project discovery in the Google prompt.'));
          return;
        }
        const lifetime = Number(result.expires_in);
        if (!Number.isFinite(lifetime) || lifetime <= 0) {
          reject(new Error('Google did not return a usable Gemini session.'));
          return;
        }
        try {
          const expiresAt = Date.now() + lifetime * 1000;
          const projects = await listStudentProjects(result.access_token, user);
          if (!projects.length) throw new Error('This Google account has no accessible active Cloud projects.');
          pendingStudentGemini = { sub: user.sub, token: result.access_token, projects, expiresAt };
          resolve(projects.length === 1
            ? { connection: applyStudentGeminiProject(user, projects[0].id), projects }
            : { connection: null, projects });
        } catch (error) {
          reject(error);
        }
      },
      error_callback: () => reject(new Error('The Google authorization window could not complete.')),
    });
    client.requestAccessToken();
  });
}

export function prepareStudentGemini() {
  return loadGoogleIdentityScript();
}

export async function initializeGoogleSignInButton(
  containerEl,
  clientId,
  onCredential,
  onError
) {
  const cleanId = (clientId || '').trim();
  if (!cleanId || !containerEl) {
    return;
  }

  try {
    await loadGoogleIdentityScript();
    if (!window.google?.accounts?.id) {
      throw new Error('Google Identity Services did not initialize.');
    }
    window.google.accounts.id.initialize({
      client_id: cleanId,
      callback: (resp) => {
        if (resp?.credential) {
          onCredential(resp.credential);
        } else {
          onError?.(new Error('Google Sign-In did not return an ID token.'));
        }
      },
    });
    containerEl.innerHTML = '';
    window.google.accounts.id.renderButton(containerEl, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      width: 280,
    });
  } catch (err) {
    onError?.(err);
  }
}

export async function verifyGoogleCredentialWithBackend(credential) {
  const apiBase = getApiBase();
  const res = await fetch(`${apiBase}/api/auth/google`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.user) {
    throw new Error(data?.error || 'Could not verify Google account with backend.');
  }
  return data.user;
}

export async function logoutGoogleSession() {
  const apiBase = getApiBase();
  try {
    await fetch(`${apiBase}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Clear client session state even if offline
  }
  try {
    window.google?.accounts?.id?.disableAutoSelect();
  } catch {
    // Ignore if GIS not loaded
  }
}

function mergeAiAndOffline(offlineResult, aiData, modelLabel, query, selectedBlockId) {
  const explicitOrAiBlock =
    offlineResult.explicitBlockId ||
    (HOSTEL_BLOCKS.some((b) => b.id === aiData?.blockId) ? aiData.blockId : null);

  const finalBlockId = explicitOrAiBlock || offlineResult.detectedBlockId || selectedBlockId || 'vyasa';
  const blockObj = HOSTEL_BLOCKS.find((b) => b.id === finalBlockId) || HOSTEL_BLOCKS[0];

  const validAiIds = Array.isArray(aiData?.serviceIds)
    ? aiData.serviceIds.filter((id) => typeof id === 'string' && Boolean(SERVICE_BY_ID[id]))
    : [];

  const offlineIds = (offlineResult.routes || []).map((r) => r.id);
  const emergencyOfflineIds = (offlineResult.routes || [])
    .filter((r) => r.urgent)
    .map((r) => r.id);

  // If Gemini returned out_of_scope/needs_clarification and local router found nothing (and no emergencies)
  if (offlineIds.length === 0 && aiData?.status === 'out_of_scope') {
    return {
      ...offlineResult,
      status: 'out_of_scope',
      routes: [],
      hasEmergency: false,
      needsAiAssist: false,
      explicitBlockId: explicitOrAiBlock,
      detectedBlockId: finalBlockId,
      blockName: blockObj.name,
      engine: 'gemini',
      modelUsed: `${modelLabel || GEMINI_PRIMARY_MODEL} · Campus Scope Check`,
      scopeMessage: CAMPUS_ONLY_MESSAGE,
      clarificationQuestion: null,
    };
  }

  if (offlineIds.length === 0 && aiData?.status === 'needs_clarification' && validAiIds.length === 0) {
    return {
      ...offlineResult,
      status: 'needs_clarification',
      routes: [],
      hasEmergency: false,
      needsAiAssist: true,
      explicitBlockId: explicitOrAiBlock,
      detectedBlockId: finalBlockId,
      blockName: blockObj.name,
      engine: 'gemini',
      modelUsed: `${modelLabel || GEMINI_PRIMARY_MODEL} · Clarification`,
      scopeMessage: null,
      clarificationQuestion: CLARIFICATION_QUESTION,
    };
  }

  const combinedIds = sortServiceIdsByPriority([
    ...emergencyOfflineIds,
    ...offlineIds,
    ...validAiIds,
  ]);

  if (combinedIds.length === 0) {
    return offlineResult;
  }

  const routes = combinedIds.map((id) => {
    const existingOffline = offlineResult.routes.find((r) => r.id === id);
    return buildRouteForService(
      SERVICE_BY_ID[id],
      finalBlockId,
      query,
      existingOffline?.matchedSegment || 'Gemini verified match'
    );
  });

  return {
    status: 'in_scope',
    routes,
    hasEmergency: routes.some((r) => r.urgent),
    needsAiAssist: false,
    explicitBlockId: explicitOrAiBlock,
    detectedLanguages: offlineResult.detectedLanguages || [],
    detectedBlockId: finalBlockId,
    blockName: blockObj.name,
    engine: 'gemini',
    modelUsed: `${modelLabel || GEMINI_PRIMARY_MODEL} · Verified Catalog`,
    scopeMessage: null,
    clarificationQuestion: null,
  };
}

export function canRunAiAssist(localResult, aiConfig = {}) {
  if (!localResult || localResult.hasEmergency) {
    return false;
  }
  const hasClearLocalMatch =
    localResult.status === 'in_scope' && (localResult.routes || []).length > 0;
  if (hasClearLocalMatch) {
    return false;
  }
  if (!localResult.needsAiAssist && localResult.status === 'out_of_scope') {
    return false;
  }
  if (isClearlyOutOfScope(localResult.campusQuery || '')) {
    return false;
  }
  return (
    Boolean(aiConfig?.aiAssistEnabled) &&
    Boolean(aiConfig?.userProfile) &&
    Boolean(aiConfig?.backendAvailable) &&
    Boolean(aiConfig?.googleConfigured) &&
    Boolean(aiConfig?.aiConfigured || getStudentGemini(aiConfig?.userProfile))
  );
}

export async function requestAiRefinement(
  query = '',
  selectedBlockId = 'vyasa',
  localResult = null,
  aiConfig = {},
  options = {}
) {
  const offline = localResult || runOfflineTriage(query, selectedBlockId);
  if (!query || !query.trim() || !canRunAiAssist(offline, aiConfig)) {
    return offline;
  }

  const student = getStudentGemini(aiConfig.userProfile);
  if (student && student.expiresAt <= Date.now()) {
    return { ...offline, aiFallbackNotice: 'Your Gemini connection expired. Reconnect in AI Assist.' };
  }

  const apiBase = getApiBase();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), student ? 17000 : 12000);
  const externalSignal = options?.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeout);
      throw new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const res = await fetch(`${apiBase}/api/triage`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        query: query.trim(),
        selectedBlockId,
        aiAssistOptedIn: true,
        ...(student && {
          geminiSource: 'student',
          geminiProject: student.projectId,
          geminiAccessToken: student.token,
        }),
      }),
    });

    if (!res.ok) {
      const detail = (student || res.status === 429) ? await res.json().catch(() => null) : null;
      return {
        ...offline,
        aiFallbackNotice:
          (detail?.budgetExhausted || (student && (res.status === 403 || res.status === 502))) && typeof detail?.error === 'string'
            ? detail.error
            : res.status === 429
            ? 'AI Assist rate limit reached — showing verified local routing.'
            : 'AI Assist unavailable — showing verified local routing.',
      };
    }

    const payload = await res.json();
    return mergeAiAndOffline(
      offline,
      payload,
      payload?.model || GEMINI_PRIMARY_MODEL,
      query,
      selectedBlockId
    );
  } catch (err) {
    if (err?.name === 'AbortError' && externalSignal?.aborted) {
      throw err;
    }
    return {
      ...offline,
      aiFallbackNotice: 'AI Assist unavailable — showing verified local routing.',
    };
  } finally {
    clearTimeout(timeout);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function runCampusTriage(
  query = '',
  selectedBlockId = 'vyasa',
  aiConfig = {},
  options = {}
) {
  const offline = runOfflineTriage(query, selectedBlockId);
  if (!query || !query.trim()) {
    return offline;
  }

  if (offline.status === 'out_of_scope' && isClearlyOutOfScope(query)) {
    return offline;
  }

  return requestAiRefinement(query, selectedBlockId, offline, aiConfig, options);
}
