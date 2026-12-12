import type { ReactNode } from 'react';
import { Camera, Clock, Home, Info, Leaf, ScanLine } from 'lucide-react';

export type PageRoute = 'home' | 'diagnosis' | 'history' | 'about';

interface LayoutProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: PageRoute; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'diagnosis', label: 'Scan Crop', icon: ScanLine },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'about', label: 'About', icon: Info },
];

export default function Layout({
  currentPage,
  onNavigate,
  children,
}: LayoutProps) {

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate('home')}
            aria-label="EthioCrop home"
          >
            <span className="brand-icon" aria-hidden="true">
              <Leaf size={18} />
            </span>
            <span className="brand-text">
              <span className="brand-name">EthioCrop</span>
              <span className="brand-tagline">Crop Health Platform</span>
            </span>
          </button>

          <nav className="desktop-nav" aria-label="Primary">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className="desktop-nav-link"
                aria-current={currentPage === id ? 'page' : undefined}
                onClick={() => onNavigate(id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="header-actions">
            {currentPage !== 'diagnosis' && (
              <button
                type="button"
                className="header-cta"
                onClick={() => onNavigate('diagnosis')}
              >
                <Camera size={16} aria-hidden="true" />
                <span>Scan a Leaf</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="main-content" tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} EthioCrop · Crop Health Platform for Growers &amp; Agronomists</span>
          <div className="footer-links">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="footer-link"
                onClick={() => onNavigate(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      <nav className="mobile-tabbar" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="mobile-tab-btn"
            aria-current={currentPage === id ? 'page' : undefined}
            onClick={() => onNavigate(id)}
          >
            <span className="mobile-tab-icon" aria-hidden="true">
              <Icon size={19} />
            </span>
            <span>{label === 'Scan Crop' ? 'Scan' : label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
