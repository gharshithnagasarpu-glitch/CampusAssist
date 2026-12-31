import { scrollCampusTo } from '../lib/campusScroll';
import { noticeIntent } from '../lib/noticeSearch';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  HOSTEL_BLOCKS,
  CAMPUS_SERVICES,
  INITIAL_LOST_FOUND,
  DEMO_SCENARIO,
  localIsoDate,
} from '../data/iithData';
import {
  canRunAiAssist,
  fetchAuthSession,
  logoutGoogleSession,
  requestAiRefinement,
} from '../lib/aiClient';
import { runOfflineTriage } from '../lib/triageEngine';

const AppStateContext = createContext(null);

const STORAGE_KEYS = {
  THEME: 'campusdesk_theme_v1',
  BLOCK: 'campusdesk_block_v1',
  REQUESTS: 'campusdesk_requests_v1',
  PLANS: 'campusdesk_plans_v1',
  LOST_FOUND: 'campusdesk_lost_found_v1',
  AI_CONFIG: 'campusdesk_ai_config_v1',
};

export const AI_CONSENT_VERSION = 2;

export function getUserConsentKey(user) {
  return String(user?.sub || user?.email || '').trim();
}

function todayIso(offsetDays = 0) {
  return localIsoDate(offsetDays);
}

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const DEFAULT_PLANS = [
  {
    id: 'plan-welcome-1',
    title: 'Check Mess Rebate 48h rule before semester break',
    type: 'Deadline',
    dueDate: todayIso(0),
    completed: false,
    linkedRequestId: null,
  },
  {
    id: 'plan-welcome-2',
    title: 'Verify DISHA / Campus Wi-Fi credentials',
    type: 'Task',
    dueDate: todayIso(1),
    completed: false,
    linkedRequestId: null,
  },
];

const DEFAULT_AI_CONFIG = {
  mode: 'offline',
  aiAssistEnabled: false,
  aiConsentVersion: 0,
  consentedUserKey: '',
  storedConsentActive: false,
  backendAvailable: false,
  googleConfigured: false,
  googleClientId: '',
  aiConfigured: false,
  studentGeminiAvailable: false,
  studentGeminiExpiresAt: 0,
  userProfile: null,
  preferredModel: 'gemini-2.5-flash',
};

export function AppStateProvider({ children }) {
  const [activeView, setActiveViewSilent] = useState('find');
  const navLockUntilRef = useRef(0);

  const navigateToSection = useCallback((sectionId) => {
    setActiveViewSilent(sectionId);
    navLockUntilRef.current = Date.now() + 750;
    if (typeof window === 'undefined') return;
    scrollCampusTo(sectionId === 'find' ? 0 : `section-${sectionId}`);
  }, []);

  const [theme, setTheme] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [selectedBlockId, setSelectedBlockId] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.BLOCK);
      if (saved && HOSTEL_BLOCKS.some((b) => b.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'vyasa';
  });

  const [triageQuery, setTriageQuery] = useState('');
  const [triageResult, setTriageResult] = useState(null);
  const [isTriaging, setIsTriaging] = useState(false);

  const triageRequestSeqRef = useRef(0);
  const triageAbortRef = useRef(null);

  const [requests, setRequests] = useState(() => {
    const saved = safeReadJson(STORAGE_KEYS.REQUESTS, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [plans, setPlans] = useState(() => {
    const saved = safeReadJson(STORAGE_KEYS.PLANS, null);
    return Array.isArray(saved) ? saved : DEFAULT_PLANS;
  });

  const [lostFoundItems, setLostFoundItems] = useState(() => {
    const saved = safeReadJson(STORAGE_KEYS.LOST_FOUND, null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    return Array.isArray(INITIAL_LOST_FOUND) ? INITIAL_LOST_FOUND : [];
  });

  const [aiConfig, setAiConfig] = useState(() => {
    const saved = safeReadJson(STORAGE_KEYS.AI_CONFIG, null);
    const trimmedKey =
      typeof saved?.consentedUserKey === 'string' ? saved.consentedUserKey.trim() : '';
    const hasValidVersionedConsent =
      saved?.aiAssistEnabled === true &&
      saved?.aiConsentVersion === AI_CONSENT_VERSION &&
      trimmedKey.length > 0;
    return {
      ...DEFAULT_AI_CONFIG,
      aiAssistEnabled: false,
      mode: 'offline',
      aiConsentVersion: hasValidVersionedConsent ? AI_CONSENT_VERSION : 0,
      consentedUserKey: hasValidVersionedConsent ? trimmedKey : '',
      storedConsentActive: hasValidVersionedConsent,
    };
  });
  const [authHydrated, setAuthHydrated] = useState(false);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [requestsDrawerOpen, setRequestsDrawerOpen] = useState(false);

  const [draftModal, setDraftModal] = useState({
    open: false,
    requestId: null,
    service: null,
    draftEmail: { to: '', subject: '', body: '' },
    blockName: '',
  });

  const [toast, setToast] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    if (!msg) return;
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (triageAbortRef.current) {
        triageAbortRef.current.abort();
      }
    };
  }, []);

  // Sync theme to document attribute + localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Persist selectedBlockId
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.BLOCK, selectedBlockId);
    } catch {
      // ignore
    }
  }, [selectedBlockId]);

  // Persist requests, plans, lostFoundItems, and safe AI preference only (never keys/tokens)
  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.REQUESTS, requests);
  }, [requests]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.PLANS, plans);
  }, [plans]);

  useEffect(() => {
    safeWriteJson(STORAGE_KEYS.LOST_FOUND, lostFoundItems);
  }, [lostFoundItems]);

  useEffect(() => {
    if (!authHydrated) return;
    const valid =
      Boolean(aiConfig.userProfile) &&
      Boolean(aiConfig.aiAssistEnabled) &&
      aiConfig.aiConsentVersion === AI_CONSENT_VERSION &&
      Boolean(aiConfig.consentedUserKey) &&
      aiConfig.consentedUserKey === getUserConsentKey(aiConfig.userProfile);
    safeWriteJson(STORAGE_KEYS.AI_CONFIG, {
      aiAssistEnabled: valid,
      aiConsentVersion: valid ? AI_CONSENT_VERSION : 0,
      consentedUserKey: valid ? aiConfig.consentedUserKey : '',
    });
  }, [
    authHydrated,
    aiConfig.userProfile,
    aiConfig.aiAssistEnabled,
    aiConfig.aiConsentVersion,
    aiConfig.consentedUserKey,
  ]);

  const applySessionToAiConfig = useCallback((prev, res) => {
    const user = res?.user || null;
    const userKey = getUserConsentKey(user);
    const hasValidConsentForUser =
      Boolean(user && userKey) &&
      prev.aiConsentVersion === AI_CONSENT_VERSION &&
      prev.consentedUserKey === userKey &&
      Boolean(prev.aiAssistEnabled || prev.storedConsentActive);
    return {
      ...prev,
      backendAvailable: Boolean(res?.available),
      googleConfigured: Boolean(res?.googleConfigured),
      googleClientId: res?.googleClientId || '',
      aiConfigured: Boolean(res?.aiConfigured),
      studentGeminiAvailable: Boolean(res?.studentGeminiAvailable),
      studentGeminiExpiresAt: userKey === getUserConsentKey(prev.userProfile) ? prev.studentGeminiExpiresAt : 0,
      userProfile: user,
      aiAssistEnabled: hasValidConsentForUser,
      mode: hasValidConsentForUser ? 'ai' : 'offline',
      aiConsentVersion: hasValidConsentForUser ? AI_CONSENT_VERSION : 0,
      consentedUserKey: hasValidConsentForUser ? userKey : '',
      storedConsentActive: false,
    };
  }, []);

  const refreshAuthSession = useCallback(
    async (force = false) => {
      const res = await fetchAuthSession(force);
      setAiConfig((prev) => applySessionToAiConfig(prev, res));
      setAuthHydrated(true);
      return res;
    },
    [applySessionToAiConfig]
  );

  // Hydrate backend session on mount
  useEffect(() => {
    let active = true;
    fetchAuthSession(false)
      .then((res) => {
        if (!active) return;
        setAiConfig((prev) => applySessionToAiConfig(prev, res));
        setAuthHydrated(true);
      })
      .catch(() => {
        if (active) setAuthHydrated(true);
      });
    return () => {
      active = false;
    };
  }, [applySessionToAiConfig]);

  const updateAiConfig = useCallback((patch) => {
    setAiConfig((prev) => {
      const nextPatch = typeof patch === 'function' ? patch(prev) : patch;
      const merged = { ...prev, ...nextPatch };
      const isAiActive =
        Boolean(merged.userProfile) &&
        Boolean(merged.aiAssistEnabled) &&
        merged.aiConsentVersion === AI_CONSENT_VERSION;
      return {
        ...merged,
        mode: isAiActive ? 'ai' : 'offline',
      };
    });
  }, []);

  const signOutGoogle = useCallback(async () => {
    await logoutGoogleSession();
    setAiConfig((prev) => ({
      ...prev,
      userProfile: null,
      aiAssistEnabled: false,
      aiConsentVersion: 0,
      consentedUserKey: '',
      storedConsentActive: false,
      mode: 'offline',
    }));
    showToast('Signed out of Google Account');
  }, [showToast]);

  const addPlan = useCallback((plan) => {
    const newPlan = {
      id: plan.id || `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: plan.title || 'Campus Task',
      type: plan.type || 'Task',
      dueDate: plan.dueDate || todayIso(0),
      completed: Boolean(plan.completed),
      linkedRequestId: plan.linkedRequestId ?? null,
    };
    setPlans((prev) => [newPlan, ...prev]);
    return newPlan;
  }, []);

  const togglePlanComplete = useCallback((id) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === id ? { ...p, completed: !p.completed } : p))
    );
  }, []);

  const deletePlan = useCallback((id) => {
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const addRequest = useCallback(
    (req) => {
      const blockObj = HOSTEL_BLOCKS?.find((b) => b.id === selectedBlockId);
      const id =
        req.id || `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const dueDate = req.dueDate || todayIso(1);
      const newReq = {
        id,
        serviceId: req.serviceId || '',
        title: req.title || 'Campus Support Request',
        officeEmail: req.officeEmail || 'office.hostel@iith.ac.in',
        primaryPhone: req.primaryPhone || '',
        blockName: req.blockName || blockObj?.name || 'Hostel Campus',
        status: req.status || 'To report',
        createdAt: req.createdAt || new Date().toISOString(),
        dueDate,
        note: req.note || '',
        savedDraft: req.savedDraft || null,
      };

      setRequests((prev) => [newReq, ...prev]);

      const followUpPlan = {
        id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: `Follow up: ${newReq.title}`,
        type: 'Follow-up',
        dueDate,
        completed: false,
        linkedRequestId: newReq.id,
      };
      setPlans((prev) => [followUpPlan, ...prev]);

      showToast(`Saved "${newReq.title}" to My Day & Requests`);
      return newReq;
    },
    [selectedBlockId, showToast]
  );

  const saveRequestDraft = useCallback(
    ({ requestId, service, blockName, draftEmail }) => {
      const cleanTo = (draftEmail?.to || '').trim() || service?.email || 'office.hostel@iith.ac.in';
      const cleanSubject =
        typeof draftEmail?.subject === 'string'
          ? draftEmail.subject
          : `[Campus Assistant IITH] ${service?.title || 'Student Support Request'}`;
      const cleanBody =
        typeof draftEmail?.body === 'string' ? draftEmail.body : '';
      const savedDraft = {
        to: cleanTo,
        subject: cleanSubject,
        body: cleanBody,
        updatedAt: new Date().toISOString(),
      };

      if (requestId && requests.some((r) => r.id === requestId)) {
        let updatedTitle = service?.title || 'Campus Request';
        setRequests((prev) =>
          prev.map((r) => {
            if (r.id !== requestId) return r;
            updatedTitle = r.title;
            return {
              ...r,
              officeEmail: cleanTo,
              note: cleanSubject,
              savedDraft,
            };
          })
        );
        showToast(`Updated saved draft for "${updatedTitle}"`);
        return requestId;
      }

      const primaryPhone = service?.phones?.[0]?.number || '';
      const created = addRequest({
        serviceId: service?.id || '',
        title: service?.title || cleanSubject || 'Campus Email Draft',
        officeEmail: cleanTo,
        primaryPhone,
        blockName: blockName || 'IITH Campus',
        status: 'To report',
        note: cleanSubject,
        savedDraft,
      });
      return created.id;
    },
    [requests, addRequest, showToast]
  );

  const updateRequestStatus = useCallback((id, status) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  }, []);

  const deleteRequest = useCallback((id) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    setPlans((prev) => prev.filter((p) => p.linkedRequestId !== id));
  }, []);

  const addLostFoundItem = useCallback(
    (item) => {
      const cleanPhone = (item.contactPhone || '').replace(/[^\d+]/g, '');
      const newItem = {
        ...item,
        id: item.id || `lf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        status: (item.status || 'lost').toLowerCase(),
        title: item.title || 'Unnamed Item',
        category: item.category || 'Personal',
        location: item.location || 'Academic Block / Hostel',
        date: item.date || todayIso(0),
        description: item.description || '',
        contactName: item.contactName || 'IITH Student',
        contactPhone: item.contactPhone || '',
        contactTel: item.contactTel || (cleanPhone ? `tel:${cleanPhone}` : ''),
        contactEmail: item.contactEmail || '',
      };
      setLostFoundItems((prev) => [newItem, ...prev]);
      showToast(`Posted "${newItem.title}" to Lost & Found`);
      return newItem;
    },
    [showToast]
  );

  const openDraftModal = useCallback(
    (payload) => {
      setRequestsDrawerOpen(false);
      const service = payload?.service || null;
      const fallbackEmail =
        service?.email ||
        CAMPUS_SERVICES?.find((s) => s.id === service?.id)?.email ||
        'office.hostel@iith.ac.in';
      const rawDraft = payload?.draftEmail || {};
      const blockObj = HOSTEL_BLOCKS?.find((b) => b.id === selectedBlockId);
      const resolvedBlockName = payload?.blockName || blockObj?.name || 'IITH Campus';
      const fallbackSubject = (
        service?.emailSubjectTemplate ||
        `[Campus Assistant IITH] ${service?.title || 'Student Support Request'}`
      ).replaceAll('{block}', resolvedBlockName);
      const fallbackBody = (
        service?.emailBodyTemplate ||
        'Dear Sir/Madam,\n\nI would like to request assistance regarding...\n\nRegards,\nStudent, IIT Hyderabad'
      )
        .replaceAll('{block}', resolvedBlockName)
        .replaceAll('{query}', service?.title || 'campus support request');

      setDraftModal({
        open: true,
        requestId: payload?.requestId || null,
        service,
        blockName: resolvedBlockName,
        draftEmail: {
          to: (rawDraft.to && rawDraft.to.trim()) || fallbackEmail,
          subject:
            typeof rawDraft.subject === 'string' ? rawDraft.subject : fallbackSubject,
          body:
            typeof rawDraft.body === 'string' ? rawDraft.body : fallbackBody,
        },
      });
    },
    [selectedBlockId]
  );

  const closeDraftModal = useCallback(() => {
    setDraftModal((prev) => ({ ...prev, open: false, requestId: null }));
  }, []);

  const triggerTriage = useCallback(
    async (customQuery, customBlockId) => {
      const nextQuery =
        customQuery !== undefined ? String(customQuery) : triageQuery;
      const nextBlockId = customBlockId || selectedBlockId;

      if (customQuery !== undefined) {
        setTriageQuery(nextQuery);
      }
      if (customBlockId) {
        setSelectedBlockId(customBlockId);
      }

      const trimmed = nextQuery.trim();
      if (!trimmed) {
        triageRequestSeqRef.current += 1;
        if (triageAbortRef.current) {
          triageAbortRef.current.abort();
          triageAbortRef.current = null;
        }
        setIsTriaging(false);
        setTriageResult(null);
        return null;
      }

      const seq = ++triageRequestSeqRef.current;
      if (triageAbortRef.current) {
        triageAbortRef.current.abort();
        triageAbortRef.current = null;
      }

      // Present verified local results immediately, even if Gemini is slow or fails
      const localResult = runOfflineTriage(trimmed, nextBlockId);
      if (!localResult.hasEmergency && noticeIntent(trimmed)) {
        localResult.noticeQuery = trimmed;
        localResult.needsAiAssist = false;
      }
      setTriageResult(localResult);
      if (localResult?.explicitBlockId && !customBlockId) {
        setSelectedBlockId(localResult.explicitBlockId);
      }

      if (localResult.noticeQuery || !canRunAiAssist(localResult, aiConfig)) {
        setIsTriaging(false);
        return localResult;
      }

      const abortController = new AbortController();
      triageAbortRef.current = abortController;
      setIsTriaging(true);

      try {
        const refined = await requestAiRefinement(
          trimmed,
          nextBlockId,
          localResult,
          aiConfig,
          { signal: abortController.signal }
        );
        if (seq !== triageRequestSeqRef.current) {
          return null;
        }
        setTriageResult(refined);
        if (refined?.explicitBlockId && !customBlockId) {
          setSelectedBlockId(refined.explicitBlockId);
        }
        if (refined?.aiFallbackNotice) {
          showToast(refined.aiFallbackNotice);
        }
        return refined;
      } catch (err) {
        if (err?.name === 'AbortError' || seq !== triageRequestSeqRef.current) {
          return null;
        }
        return localResult;
      } finally {
        if (seq === triageRequestSeqRef.current) {
          setIsTriaging(false);
          if (triageAbortRef.current === abortController) {
            triageAbortRef.current = null;
          }
        }
      }
    },
    [triageQuery, selectedBlockId, aiConfig, showToast]
  );

  const runDemoScenario = useCallback(async () => {
    const demoQuery =
      typeof DEMO_SCENARIO === 'string'
        ? DEMO_SCENARIO
        : DEMO_SCENARIO?.query ||
          'Vyasa hostel fan kharab hai, mess rebate for 6 days, and wifi pani cheyatledu';
    const demoBlockId =
      (typeof DEMO_SCENARIO === 'object' &&
        (DEMO_SCENARIO?.blockId || DEMO_SCENARIO?.selectedBlockId)) ||
      'vyasa';
    const today = todayIso(0);

    navigateToSection('find');
    setSelectedBlockId(demoBlockId);
    setTriageQuery(demoQuery);

    const res = await triggerTriage(demoQuery, demoBlockId);

    const demoFollowUpTitle =
      (typeof DEMO_SCENARIO === 'object' &&
        (DEMO_SCENARIO?.followUpPlan?.title || DEMO_SCENARIO?.followUpTitle)) ||
      'Follow up with Vyasa Electrical Wing on room fan repair';

    const demoPlanId =
      (typeof DEMO_SCENARIO === 'object' && DEMO_SCENARIO?.followUpPlan?.id) ||
      'plan-demo-vyasa';

    setRequests((prev) => {
      const exists = prev.some((r) => r.id === 'req-demo-vyasa');
      if (exists) return prev;
      const vyasa = HOSTEL_BLOCKS?.find((b) => b.id === demoBlockId);
      const demoReq = {
        id: 'req-demo-vyasa',
        serviceId: 'electrical',
        title: 'Vyasa Room Fan / Electrical Repair',
        officeEmail: 'elec.complaints@iith.ac.in',
        primaryPhone: vyasa?.electricalPhone || '040-2301 6833',
        blockName: vyasa?.name || 'Vyasa Hostel',
        status: 'To report',
        createdAt: new Date().toISOString(),
        dueDate: today,
        note: 'Seeded from 60-second Vyasa night demo',
        savedDraft: null,
      };
      return [demoReq, ...prev];
    });

    setPlans((prev) => {
      const exists = prev.some(
        (p) => p.linkedRequestId === 'req-demo-vyasa' || p.id === demoPlanId
      );
      if (exists) return prev;
      return [
        {
          id: demoPlanId,
          title: demoFollowUpTitle,
          type: DEMO_SCENARIO?.followUpPlan?.type || 'Follow-up',
          dueDate: today,
          completed: false,
          linkedRequestId: 'req-demo-vyasa',
        },
        ...prev,
      ];
    });

    showToast('Loaded Vyasa night demo scenario');
    return res;
  }, [navigateToSection, triggerTriage, showToast]);

  const value = useMemo(
    () => ({
      activeView,
      setActiveView: navigateToSection,
      setActiveViewSilent,
      navigateToSection,
      navLockUntilRef,
      theme,
      toggleTheme,
      selectedBlockId,
      setSelectedBlockId,
      triageQuery,
      setTriageQuery,
      triageResult,
      setTriageResult,
      isTriaging,
      setIsTriaging,
      triggerTriage,
      runDemoScenario,
      requests,
      addRequest,
      saveRequestDraft,
      updateRequestStatus,
      deleteRequest,
      plans,
      addPlan,
      togglePlanComplete,
      deletePlan,
      lostFoundItems,
      addLostFoundItem,
      draftModal,
      openDraftModal,
      closeDraftModal,
      aiConfig,
      updateAiConfig,
      refreshAuthSession,
      signOutGoogle,
      aiModalOpen,
      setAiModalOpen,
      requestsDrawerOpen,
      setRequestsDrawerOpen,
      toast,
      showToast,
    }),
    [
      activeView,
      navigateToSection,
      theme,
      toggleTheme,
      selectedBlockId,
      triageQuery,
      triageResult,
      isTriaging,
      triggerTriage,
      runDemoScenario,
      requests,
      addRequest,
      saveRequestDraft,
      updateRequestStatus,
      deleteRequest,
      plans,
      addPlan,
      togglePlanComplete,
      deletePlan,
      lostFoundItems,
      addLostFoundItem,
      draftModal,
      openDraftModal,
      closeDraftModal,
      aiConfig,
      updateAiConfig,
      refreshAuthSession,
      signOutGoogle,
      aiModalOpen,
      requestsDrawerOpen,
      toast,
      showToast,
    ]
  );

  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside <AppStateProvider>');
  }
  return ctx;
}
