import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { Footer } from './components/Footer';
import { Header, type AppRoute } from './components/Header';
import { INITIAL_PORTFOLIO_DATA } from './data/initialPortfolio';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { WorksPage } from './pages/WorksPage';
import {
  fetchPortfolio,
  fetchStatus,
  getSavedAdminToken,
  loginAdmin,
  saveAdminToken,
  verifyAdminSession,
} from './services/portfolioService';
import type { PortfolioData, StorageStatus } from './types/portfolio';

function parseRouteFromHash(): AppRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!hash || hash === 'home') return { page: 'home' };
  if (hash === 'works') return { page: 'works' };
  if (hash === 'about') return { page: 'about' };
  if (hash === 'contact') return { page: 'contact' };
  if (hash === 'admin') return { page: 'admin' };
  if (hash.startsWith('works/')) {
    const projectId = decodeURIComponent(hash.slice('works/'.length));
    if (projectId) return { page: 'project', projectId };
  }
  return { page: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/home';
    case 'works':
      return '#/works';
    case 'project':
      return `#/works/${encodeURIComponent(route.projectId)}`;
    case 'about':
      return '#/about';
    case 'contact':
      return '#/contact';
    case 'admin':
      return '#/admin';
  }
}

function getRouteKey(route: AppRoute): string {
  return route.page === 'project' ? `project:${route.projectId}` : route.page;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  const [portfolio, setPortfolio] = useState<PortfolioData>(INITIAL_PORTFOLIO_DATA);
  const [status, setStatus] = useState<StorageStatus>({
    storageMode: 'server',
    storageLabel: '연결 확인 중...',
    emailConfigured: false,
    emailProviderLabel: '미연결',
    emailRecipient: 'apsddus4181@gmail.com',
  });
  const [serverConnected, setServerConnected] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [adminToken, setAdminToken] = useState<string | null>(() => getSavedAdminToken());
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeAnimationRef = useRef<Animation | null>(null);
  const transitionTokenRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      activeAnimationRef.current?.cancel();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const [portfolioResult, statusResult] = await Promise.all([
        fetchPortfolio(),
        fetchStatus(),
      ]);
      if (!active) return;

      setPortfolio(portfolioResult.data);
      setServerConnected(portfolioResult.serverConnected);
      setStatus(statusResult);

      const savedToken = getSavedAdminToken();
      if (savedToken) {
        const valid = await verifyAdminSession(savedToken, portfolioResult.serverConnected);
        if (!active) return;
        if (valid) {
          setAdminToken(savedToken);
          setIsAdminAuthenticated(true);
        } else {
          saveAdminToken(null);
          setAdminToken(null);
          setIsAdminAuthenticated(false);
        }
      }
      setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const performDissolveTransition = useCallback((nextRoute: AppRoute, updateUrl: boolean) => {
    const token = ++transitionTokenRef.current;
    const el = stageRef.current;

    if (updateUrl) {
      const targetHash = routeToHash(nextRoute);
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    }

    if (!el || typeof el.animate !== 'function') {
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    activeAnimationRef.current?.cancel();

    const fadeOut = el.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: 'translate3d(0, -6px, 0)' },
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        fill: 'forwards',
      }
    );
    activeAnimationRef.current = fadeOut;

    fadeOut.onfinish = () => {
      if (transitionTokenRef.current !== token) return;
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });

      requestAnimationFrame(() => {
        if (transitionTokenRef.current !== token || !stageRef.current) return;
        const fadeIn = stageRef.current.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 580,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards',
          }
        );
        activeAnimationRef.current = fadeIn;
        fadeIn.onfinish = () => {
          if (transitionTokenRef.current === token) {
            fadeIn.cancel();
          }
        };
      });
    };
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseRouteFromHash();
      performDissolveTransition(next, false);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [performDissolveTransition]);

  const navigate = useCallback(
    (nextRoute: AppRoute) => {
      if (getRouteKey(nextRoute) === getRouteKey(route)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      performDissolveTransition(nextRoute, true);
    },
    [route, performDissolveTransition]
  );

  const handleLoginSubmit = async (password: string) => {
    const result = await loginAdmin(password, serverConnected);
    if (result.ok && result.token) {
      saveAdminToken(result.token);
      setAdminToken(result.token);
      setIsAdminAuthenticated(true);
      setLoginModalOpen(false);
      navigate({ page: 'admin' });
      return { ok: true };
    }
    return { ok: false, error: result.error };
  };

  const handleLogout = () => {
    saveAdminToken(null);
    setAdminToken(null);
    setIsAdminAuthenticated(false);
    navigate({ page: 'home' });
  };

  const resolveRoute = (target: AppRoute): AppRoute =>
    target.page === 'admin' && !isAdminAuthenticated ? { page: 'home' } : target;

  const renderScene = (sceneRoute: AppRoute) => {
    switch (sceneRoute.page) {
      case 'home':
        return <HomePage portfolio={portfolio} onNavigate={navigate} />;
      case 'works':
        return <WorksPage projects={portfolio.projects} onNavigate={navigate} />;
      case 'project':
        return (
          <ProjectDetailPage
            projects={portfolio.projects}
            projectId={sceneRoute.projectId}
            onNavigate={navigate}
          />
        );
      case 'about':
        return <AboutPage about={portfolio.about} />;
      case 'contact':
        return <ContactPage contact={portfolio.contact} status={status} />;
      case 'admin':
        return isAdminAuthenticated ? (
          <AdminPage
            portfolio={portfolio}
            status={status}
            adminToken={adminToken}
            serverConnected={serverConnected}
            onPortfolioSaved={(updated) => setPortfolio(updated)}
            onLogout={handleLogout}
            onNavigate={navigate}
          />
        ) : (
          <HomePage portfolio={portfolio} onNavigate={navigate} />
        );
    }
  };

  const effectiveRoute = resolveRoute(route);

  return (
    <div className="min-h-screen flex flex-col bg-[#F0EEE9] text-[#302B27]">
      <Header
        route={effectiveRoute}
        isAdminAuthenticated={isAdminAuthenticated}
        onNavigate={navigate}
        onOpenAdminLogin={() => setLoginModalOpen(true)}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-[1360px] mx-auto px-6 sm:px-10 py-32 text-center">
            <p className="font-display italic text-2xl text-[#817568]">
              Preparing Exhibition...
            </p>
          </div>
        ) : (
          <div ref={stageRef} className="scene-container">
            {renderScene(effectiveRoute)}
          </div>
        )}
      </main>

      <Footer contact={portfolio.contact} onNavigate={navigate} />

      <AdminLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onSubmitPassword={handleLoginSubmit}
      />
    </div>
  );
}
