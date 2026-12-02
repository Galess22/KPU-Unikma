import { useCallback, useEffect, useState } from 'react';
import { PublicRoute, TopNav } from './components/TopNav';
import { apiRequest } from './lib/api';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { CandidatePage } from './pages/CandidatePage';
import { CompletionPage } from './pages/CompletionPage';
import { LandingPage } from './pages/LandingPage';
import { PublicResultsPage } from './pages/PublicResultsPage';
import { VoterLoginPage } from './pages/VoterLoginPage';
import { VotingPage } from './pages/VotingPage';
import type { AdminUser, PublicElectionPayload, VoterProfile } from './types/election';

function getInitialRoute(): PublicRoute {
  const path = window.location.pathname;
  const valid: PublicRoute[] = [
    '/',
    '/kandidat',
    '/login',
    '/voting',
    '/selesai',
    '/hasil',
    '/admin/login',
    '/admin',
  ];
  return valid.includes(path as PublicRoute) ? (path as PublicRoute) : '/';
}

export default function App() {
  const [route, setRoute] = useState<PublicRoute>(getInitialRoute);
  const [publicData, setPublicData] = useState<PublicElectionPayload | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [voterProfile, setVoterProfile] = useState<VoterProfile | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [completionToast, setCompletionToast] = useState<string | null>(null);

  const loadPublicData = useCallback(async () => {
    try {
      const data = await apiRequest<PublicElectionPayload>('/api/public/election');
      setPublicData(data);
    } catch {
      // handled gracefully
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (next: PublicRoute) => {
      if (window.location.pathname !== next) {
        window.history.pushState({}, '', next);
      }
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (next === '/' || next === '/kandidat' || next === '/hasil') {
        loadPublicData();
      }
    },
    [loadPublicData],
  );

  if (route === '/admin') {
    return (
      <AdminDashboard
        adminUser={adminUser}
        onNavigate={navigate}
        onLogout={() => {
          setAdminUser(null);
          loadPublicData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopNav currentRoute={route} onNavigate={navigate} />

      <div className="flex-1">
        {route === '/' && (
          <LandingPage data={publicData} loading={loadingPublic} onNavigate={navigate} />
        )}
        {route === '/kandidat' && (
          <CandidatePage data={publicData} loading={loadingPublic} onNavigate={navigate} />
        )}
        {route === '/login' && (
          <VoterLoginPage
            electionData={publicData}
            onNavigate={navigate}
            onLoginSuccess={(voter) => setVoterProfile(voter)}
          />
        )}
        {route === '/voting' && (
          <VotingPage
            initialVoter={voterProfile}
            onNavigate={navigate}
            onVoteComplete={(msg) => {
              setVoterProfile(null);
              setCompletionToast(msg);
              loadPublicData();
            }}
          />
        )}
        {route === '/selesai' && (
          <CompletionPage toastMessage={completionToast} onNavigate={navigate} />
        )}
        {route === '/hasil' && (
          <PublicResultsPage data={publicData} loading={loadingPublic} />
        )}
        {route === '/admin/login' && (
          <AdminLoginPage
            onNavigate={navigate}
            onAdminLoginSuccess={(user) => setAdminUser(user)}
          />
        )}
      </div>
    </div>
  );
}
