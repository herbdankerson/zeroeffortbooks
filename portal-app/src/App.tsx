import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Layers,
  ListChecks,
  LogOut,
  MessageSquare,
  Shield,
} from 'lucide-react';
import { ApiError, fetchMe, fetchOwnerGlobalRules } from './lib/api';
import { readStoredSession, signOutSession } from './lib/auth';
import type { MeResponse, ZebSession } from './lib/types';
import { AssistantChatBar } from './components/AssistantChatBar';
import { AuthGate } from './components/AuthGate';
import { ClusterReviewTab } from './components/ClusterReviewTab';
import { MyRulesAuditTab } from './components/MyRulesAuditTab';
import { OwnerGlobalRulesTab } from './components/OwnerGlobalRulesTab';
import { SummaryExportView } from './components/SummaryExportView';
import { ZebLogo } from './components/ZebLogo';

type PortalTab = 'review' | 'summary' | 'my-rules' | 'global-rules';

function readInitialTab(): PortalTab {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (hash === 'review') return 'review';
  if (hash === 'my-rules') return 'my-rules';
  if (hash === 'global-rules') return 'global-rules';
  if (hash === 'summary') return 'summary';
  return 'review';
}

export const App: React.FC = () => {
  const [session, setSession] = useState<ZebSession | null>(() => readStoredSession());
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loadingMe, setLoadingMe] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>(readInitialTab);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isOwnerAuthorized, setIsOwnerAuthorized] = useState(false);

  const [chatOpen, setChatOpen] = useState(true);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [draftPrompt, setDraftPrompt] = useState<string | null>(null);

  const loadAccount = useCallback(async (token: string) => {
    setLoadingMe(true);
    setAuthError(null);
    try {
      const data = await fetchMe(token);
      setMe(data);
      if (data.jobs && data.jobs.length > 0) {
        setSelectedJobId((prev) =>
          prev && data.jobs.some((j) => j.id === prev) ? prev : data.jobs[0].id,
        );
      }

      // Strictly probe owner-only endpoint; hide tab completely on 403
      try {
        await fetchOwnerGlobalRules(token, { limit: 1, offset: 0 });
        setIsOwnerAuthorized(true);
      } catch (ownerErr) {
        if (ownerErr instanceof ApiError && ownerErr.status === 403) {
          setIsOwnerAuthorized(false);
        } else {
          setIsOwnerAuthorized(false);
        }
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await signOutSession(null);
        setSession(null);
        setMe(null);
      } else {
        setAuthError(err instanceof ApiError ? err.detail : 'Unable to load account.');
      }
    } finally {
      setLoadingMe(false);
    }
  }, []);

  useEffect(() => {
    if (session?.access_token) {
      void loadAccount(session.access_token);
    }
  }, [session, loadAccount]);

  useEffect(() => {
    const onHashChange = () => setActiveTab(readInitialTab());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectTab = useCallback((tab: PortalTab) => {
    setActiveTab(tab);
    window.history.replaceState(null, '', `#${tab}`);
  }, []);

  const selectedJob = useMemo(() => {
    if (!me?.jobs?.length) return null;
    return me.jobs.find((j) => j.id === selectedJobId) || me.jobs[0];
  }, [me, selectedJobId]);

  const handleSignOut = useCallback(async () => {
    await signOutSession(session);
    setSession(null);
    setMe(null);
    setIsOwnerAuthorized(false);
  }, [session]);

  const handleOpenChatWithPrompt = useCallback((prompt: string) => {
    setChatOpen(true);
    setPendingPrompt(prompt);
  }, []);

  const handlePrefillChat = useCallback((draft: string) => {
    setChatOpen(true);
    setDraftPrompt(draft);
  }, []);

  if (!session?.access_token) {
    return <AuthGate onSignedIn={(newSession) => setSession(newSession)} />;
  }

  return (
    <div className={`app ${chatOpen ? '' : 'chat-collapsed'}`}>
      <aside className="zeb-sidebar" aria-label="Portal navigation">
        <div>
          <a href="../index.html" className="brand" aria-label="ZeroEffortBooks home">
            <ZebLogo height={26} dark />
          </a>

          {me?.jobs && me.jobs.length > 0 && (
            <div className="ws-box">
              <label htmlFor="zeb-ws-select">Tax Year Workspace</label>
              <select
                id="zeb-ws-select"
                className="ws-select"
                value={selectedJob?.id || ''}
                onChange={(e) => setSelectedJobId(e.target.value)}
              >
                {me.jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    Tax Year {j.tax_year} ({j.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <nav aria-label="Portal sections">
            <button
              type="button"
              className={`nav-item ${activeTab === 'review' ? 'active' : ''}`}
              aria-current={activeTab === 'review' ? 'page' : undefined}
              onClick={() => selectTab('review')}
            >
              <span className="nav-item-label">
                <Layers size={16} />
                Review Queue
              </span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeTab === 'summary' ? 'active' : ''}`}
              aria-current={activeTab === 'summary' ? 'page' : undefined}
              onClick={() => selectTab('summary')}
            >
              <span className="nav-item-label">
                <FileSpreadsheet size={16} />
                Summary &amp; Export
              </span>
            </button>

            <button
              type="button"
              className={`nav-item ${activeTab === 'my-rules' ? 'active' : ''}`}
              aria-current={activeTab === 'my-rules' ? 'page' : undefined}
              onClick={() => selectTab('my-rules')}
            >
              <span className="nav-item-label">
                <ListChecks size={16} />
                My Rules
              </span>
            </button>

            {isOwnerAuthorized && (
              <button
                type="button"
                className={`nav-item ${activeTab === 'global-rules' ? 'active' : ''}`}
                aria-current={activeTab === 'global-rules' ? 'page' : undefined}
                onClick={() => selectTab('global-rules')}
              >
                <span className="nav-item-label">
                  <Shield size={16} />
                  Global Rules
                </span>
                <span className="badge badge-blue">Owner</span>
              </button>
            )}
          </nav>
        </div>

        <div className="user-foot">
          {me?.client && (
            <div className="user-meta">
              <strong>{me.client.full_name || me.client.business_name || 'Signed in'}</strong>
              <span>{me.client.email}</span>
            </div>
          )}

          <button
            type="button"
            className="sidebar-btn sidebar-btn-blue"
            onClick={() => setChatOpen((prev) => !prev)}
          >
            <MessageSquare size={15} />
            {chatOpen ? 'Hide Assistant' : 'Open Assistant'}
          </button>

          <button
            type="button"
            className="sidebar-btn"
            onClick={() => void handleSignOut()}
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="zeb-main">
        {authError && (
          <div className="alert alert-err" role="alert">
            <span>{authError}</span>
          </div>
        )}

        {loadingMe && !me ? (
          <div className="zeb-empty">
            <p>Loading your ZeroEffortBooks workspace…</p>
          </div>
        ) : (
          <>
            {activeTab === 'review' && (
              <ClusterReviewTab
                token={session.access_token}
                job={selectedJob}
                onPrefillChat={handlePrefillChat}
              />
            )}

            {activeTab === 'summary' && (
              <SummaryExportView token={session.access_token} job={selectedJob} />
            )}

            {activeTab === 'my-rules' && (
              <MyRulesAuditTab
                token={session.access_token}
                onOpenChatWithPrompt={handleOpenChatWithPrompt}
              />
            )}

            {activeTab === 'global-rules' && (
              <OwnerGlobalRulesTab token={session.access_token} />
            )}
          </>
        )}
      </main>

      {chatOpen && (
        <AssistantChatBar
          token={session.access_token}
          jobId={selectedJob?.id || null}
          jobLabel={selectedJob ? `TY ${selectedJob.tax_year}` : 'All jobs'}
          pendingPrompt={pendingPrompt}
          onPendingPromptConsumed={() => setPendingPrompt(null)}
          draftPrompt={draftPrompt}
          onDraftPromptConsumed={() => setDraftPrompt(null)}
          onClose={() => setChatOpen(false)}
        />
      )}
    </div>
  );
};
