import { useEffect, useState } from 'react';
import Layout, { type PageRoute } from './components/Layout';
import AboutPage from './pages/AboutPage';
import DiagnosisPage from './pages/DiagnosisPage';
import HistoryPage from './pages/HistoryPage';
import HomePage from './pages/HomePage';

const ROUTE_PATHS: Record<PageRoute, string> = {
  home: '/',
  diagnosis: '/diagnosis',
  history: '/history',
  about: '/about',
};

const ROUTE_TITLES: Record<PageRoute, string> = {
  home: 'EthioCrop — Crop Health Platform',
  diagnosis: 'Scan a Leaf — EthioCrop',
  history: 'Scan History — EthioCrop',
  about: 'About — EthioCrop',
};

function pathToRoute(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/diagnosis') return 'diagnosis';
  if (clean === '/history') return 'history';
  if (clean === '/about') return 'about';
  return 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    pathToRoute(window.location.pathname),
  );

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(pathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = ROUTE_TITLES[currentPage];
  }, [currentPage]);

  const navigate = (page: PageRoute) => {
    if (page !== currentPage) {
      window.history.pushState(null, '', ROUTE_PATHS[page]);
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={navigate}>
      {currentPage === 'home' && <HomePage onNavigate={navigate} />}
      {currentPage === 'diagnosis' && <DiagnosisPage />}
      {currentPage === 'history' && <HistoryPage />}
      {currentPage === 'about' && <AboutPage />}
    </Layout>
  );
}
