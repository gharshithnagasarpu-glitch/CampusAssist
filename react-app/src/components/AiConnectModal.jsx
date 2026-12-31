import { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import {
  AI_CONSENT_VERSION,
  getUserConsentKey,
  useAppState,
} from '../context/AppStateContext';
import {
  applyStudentGeminiProject,
  clearStudentGemini,
  connectStudentGemini,
  getStudentGemini,
  prepareStudentGemini,
  initializeGoogleSignInButton,
  verifyGoogleCredentialWithBackend,
} from '../lib/aiClient';

export default function AiConnectModal() {
  const {
    aiConfig,
    updateAiConfig,
    refreshAuthSession,
    signOutGoogle,
    aiModalOpen,
    setAiModalOpen,
    showToast,
  } = useAppState();

  const googleBtnRef = useRef(null);
  const [isWorking, setIsWorking] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [oauthReady, setOauthReady] = useState(false);

  useEffect(() => {
    if (!aiModalOpen || !aiConfig.userProfile || !aiConfig.studentGeminiAvailable) return;
    let active = true;
    prepareStudentGemini().then(() => {
      if (active) setOauthReady(true);
    }).catch(() => {
      if (active) setStatusMsg({ type: 'error', text: 'Google authorization could not load.' });
    });
    return () => { active = false; };
  }, [aiModalOpen, aiConfig.userProfile, aiConfig.studentGeminiAvailable]);

  useEffect(() => {
    if (!aiModalOpen) return;
    setStatusMsg(null);
    setIsChecking(true);
    refreshAuthSession(true)
      .catch(() => {})
      .finally(() => setIsChecking(false));
  }, [aiModalOpen, refreshAuthSession]);

  useEffect(() => {
    if (!aiModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setAiModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiModalOpen, setAiModalOpen]);

  useEffect(() => {
    if (
      !aiModalOpen ||
      aiConfig.userProfile ||
      !aiConfig.googleConfigured ||
      !aiConfig.googleClientId ||
      !googleBtnRef.current
    ) {
      return;
    }

    initializeGoogleSignInButton(
      googleBtnRef.current,
      aiConfig.googleClientId,
      async (credential) => {
        setIsWorking(true);
        setStatusMsg(null);
        try {
          const user = await verifyGoogleCredentialWithBackend(credential);
          updateAiConfig({
            userProfile: user,
            aiAssistEnabled: false,
            aiConsentVersion: 0,
            consentedUserKey: '',
            storedConsentActive: false,
          });
          setStatusMsg({
            type: 'success',
            text: `Signed in as ${user.name} (${user.email}). Connect Gemini below to use your project for AI Assist.`,
          });
          showToast(`Signed in: ${user.name}`);
        } catch (err) {
          setStatusMsg({
            type: 'error',
            text: err?.message || 'Could not complete Google Sign-In.',
          });
        } finally {
          setIsWorking(false);
        }
      },
      (err) => {
        setStatusMsg({
          type: 'error',
          text: err?.message || 'Google Sign-In could not load in this browser.',
        });
      }
    );
  }, [
    aiModalOpen,
    aiConfig.userProfile,
    aiConfig.googleConfigured,
    aiConfig.googleClientId,
    updateAiConfig,
    showToast,
  ]);

  if (!aiModalOpen) return null;

  const isSignedIn = Boolean(aiConfig.userProfile);
  const aiAssistReady =
    isSignedIn &&
    Boolean(aiConfig.aiAssistEnabled) &&
    Boolean(aiConfig.backendAvailable) &&
    Boolean(aiConfig.aiConfigured || aiConfig.studentGeminiExpiresAt > Date.now());

  const studentProject = getStudentGemini(aiConfig.userProfile);
  const applyConnection = (connection) => {
    updateAiConfig({
      studentGeminiExpiresAt: connection.expiresAt,
      aiAssistEnabled: true,
      aiConsentVersion: AI_CONSENT_VERSION,
      consentedUserKey: getUserConsentKey(aiConfig.userProfile),
      storedConsentActive: false,
    });
    setProjects([]);
    setProjectId('');
    setStatusMsg({ type: 'success', text: 'Google access granted. Try a campus query to test your project.' });
  };

  const handleConnectGemini = async () => {
    setStatusMsg(null);
    if (projects.length) {
      try {
        applyConnection(applyStudentGeminiProject(aiConfig.userProfile, projectId));
      } catch (error) {
        setProjects([]);
        setProjectId('');
        setStatusMsg({ type: 'error', text: error.message });
      }
      return;
    }

    setIsWorking(true);
    try {
      const result = await connectStudentGemini(aiConfig.googleClientId, aiConfig.userProfile);
      if (result.connection) {
        applyConnection(result.connection);
      } else {
        setProjects(result.projects);
      }
    } catch (error) {
      setStatusMsg({ type: 'error', text: error.message });
    } finally {
      setIsWorking(false);
    }
  };
  const handleDisconnectGemini = () => {
    clearStudentGemini();
    setProjects([]);
    setProjectId('');
    updateAiConfig({ studentGeminiExpiresAt: 0, aiAssistEnabled: false, aiConsentVersion: 0, consentedUserKey: '', storedConsentActive: false });
    setStatusMsg({ type: 'info', text: 'Gemini disconnected from this tab.' });
  };

  const handleToggleAiAssist = () => {
    const next = !aiConfig.aiAssistEnabled;
    if (next) {
      updateAiConfig({
        aiAssistEnabled: true,
        aiConsentVersion: AI_CONSENT_VERSION,
        consentedUserKey: getUserConsentKey(aiConfig.userProfile),
        storedConsentActive: false,
      });
    } else {
      updateAiConfig({
        aiAssistEnabled: false,
        aiConsentVersion: 0,
        consentedUserKey: '',
        storedConsentActive: false,
      });
    }
    setStatusMsg({
      type: 'info',
      text: next
        ? 'AI Assist enabled for campus triage.'
        : 'Switched to instant local routing only.',
    });
    showToast(next ? 'AI Assist enabled' : 'Using Local IITH Routing');
  };

  const handleSignOut = async () => {
    setIsWorking(true);
    try {
      handleDisconnectGemini();
      await signOutGoogle();
      setStatusMsg({
        type: 'info',
        text: 'Signed out. Campus Assistant continues with instant local routing.',
      });
    } finally {
      setIsWorking(false);
    }
  };

  const handleManualRefresh = async () => {
    setIsChecking(true);
    try {
      const res = await refreshAuthSession(true);
      setStatusMsg({
        type: res?.available ? 'info' : 'error',
        text: res?.available
          ? 'Connected to Campus Assistant AI backend.'
          : 'Backend AI service is unavailable here — running in local-only mode.',
      });
    } finally {
      setIsChecking(false);
    }
  };

  const currentModeBadge = aiAssistReady
    ? 'AI Assist · Gemini'
    : isSignedIn
    ? 'Signed in · Local Mode'
    : 'Local Routing · Ready';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-connect-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setAiModalOpen(false);
      }}
    >
      <div className="glass-card-strong w-full max-w-[560px] rounded-3xl p-4 sm:p-6 max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500/20 via-violet-500/20 to-emerald-500/20 border border-violet-500/30 flex items-center justify-center text-violet-600 dark:text-violet-300 shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="ai-connect-title"
                    className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)]"
                  >
                    Campus Assistant AI Assist
                  </h2>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 whitespace-nowrap">
                    {currentModeBadge}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  IIT Hyderabad (@iith.ac.in) Google account required for optional AI Assist on unmatched, typo, or Odia queries. Local routing always works without sign-in.
                </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAiModalOpen(false)}
            aria-label="Close AI settings modal"
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/20 text-[var(--text-primary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Google Sign-In & AI Assist Section */}
        <div className="space-y-4">
          <div className="rounded-2xl p-4 bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] space-y-3.5">
            {isSignedIn ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {aiConfig.userProfile.picture ? (
                      <img
                        src={aiConfig.userProfile.picture}
                        alt={aiConfig.userProfile.name}
                        className="w-9 h-9 rounded-full object-cover border border-white/50 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {(aiConfig.userProfile.name || 'G').slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {aiConfig.userProfile.name}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {aiConfig.userProfile.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/80 dark:bg-slate-800/80 text-rose-600 dark:text-rose-300 border border-rose-500/25 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>

                {aiConfig.studentGeminiAvailable && (
                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] p-3">
                    <p className="text-xs text-[var(--text-muted)]">
                      Connect Gemini to find projects available to your IIT Hyderabad account. Unmatched campus queries use the selected project’s Gemini quota.
                    </p>
                    {studentProject && studentProject.expiresAt > Date.now() ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>{studentProject.projectId}</span>
                        <button type="button" onClick={handleDisconnectGemini} className="underline">
                          Disconnect Gemini
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-end gap-2">
                        {projects.length > 0 && (
                          <label className="min-w-0 flex-1 text-xs">
                            Choose a Google Cloud project
                            <select value={projectId} onChange={(event) => setProjectId(event.target.value)}
                              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-2">
                              <option value="">Select a project</option>
                              {projects.map((project) => (
                                <option key={project.id} value={project.id}>
                                  {project.label === project.id ? project.id : `${project.label} (${project.id})`}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        <button type="button" disabled={!oauthReady || isWorking || (projects.length > 0 && !projectId)}
                          onClick={handleConnectGemini}
                          className="rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50">
                          {isWorking ? 'Finding your projects…' : 'Connect Gemini'}
                        </button>
                      </div>
                    )}
                    <p className="text-[11px] text-[var(--text-muted)]">The connection lasts for this tab until Google access expires.</p>
                  </div>
                )}
                {(aiConfig.aiConfigured || studentProject) && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        Enable AI Assist (Gemini)
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {(aiConfig.aiConfigured || studentProject)
                          ? 'Opt-in only: when ON, unmatched or ambiguous campus queries are sent to Google Gemini via the backend. Local routing and emergencies always stay local.'
                          : 'Reconnect Gemini to continue using your project.'}
                      </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(aiConfig.aiAssistEnabled)}
                    onClick={handleToggleAiAssist}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer shrink-0 ${
                      aiConfig.aiAssistEnabled
                        ? 'bg-emerald-600 text-white border-transparent'
                        : 'bg-white/75 dark:bg-white/10 text-[var(--text-secondary)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {aiConfig.aiAssistEnabled ? 'AI Assist: ON' : 'AI Assist: OFF'}
                  </button>
                </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Continue with Google
                    </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Sign in with your IIT Hyderabad (@iith.ac.in) Google account to unlock optional AI Assist.
                      </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleManualRefresh}
                    aria-label="Refresh AI backend status"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/70 dark:bg-slate-800/70 text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                  >
                    <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {aiConfig.backendAvailable && aiConfig.googleConfigured ? (
                  <div className="pt-1 space-y-2">
                    <div
                      ref={googleBtnRef}
                      data-testid="google-signin-button"
                      className="min-h-[44px] flex items-center"
                    />
                    {isWorking && (
                      <p className="text-xs font-medium text-sky-600 dark:text-sky-300">
                        Verifying Google sign-in…
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl p-3 bg-white/70 dark:bg-slate-900/60 border border-[var(--border-subtle)] flex items-start gap-2.5">
                    <UserCheck className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                    <div className="text-xs text-[var(--text-secondary)] space-y-1">
                      <p className="font-semibold text-[var(--text-primary)]">
                        Local-Only Mode Active
                      </p>
                      <p>
                        {!aiConfig.backendAvailable
                          ? 'This standalone build is running without a Campus Assistant backend. All 20 IITH offices, phone numbers, email drafts, My Day, and Lost & Found work locally.'
                          : 'Google Sign-In is not configured on this server yet. Local IITH routing works immediately without sign-in.'}
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Local Routing Always Available Card */}
          <div className="rounded-2xl p-3.5 bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                Scoped to IIT Hyderabad:
              </span>{' '}
              Emergency routes work immediately locally, and AI Assist only maps IITH campus requests to verified Campus Assistant services.
            </div>
          </div>
        </div>

        {/* Status feedback */}
        {statusMsg && (
          <div
            className={`mt-4 flex items-start gap-2 p-3 rounded-2xl text-xs border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200'
                : statusMsg.type === 'error'
                ? 'bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-200'
                : 'bg-sky-500/10 border-sky-500/25 text-sky-800 dark:text-sky-200'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span>Verified IITH numbers &amp; drafts stay available offline.</span>
          <button
            type="button"
            onClick={() => setAiModalOpen(false)}
            className="px-3 py-1.5 rounded-xl font-semibold text-[var(--text-primary)] bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
