import React, { useEffect, useState } from 'react';
import { Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import { Logo } from './Logo';
import { LanguageSelector } from './LanguageSelector';
import { useLanguage } from '../lib/i18n';
import type { AuthUser } from '../lib/api';

interface NavbarProps {
  activeSection: string;
  currentUser: AuthUser | null;
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onOpenDashboard: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeSection,
  currentUser,
  onOpenAuth,
  onOpenDashboard,
  onLogout,
}) => {
  const { t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { id: 'home', label: t.navHome, href: '#home' },
    { id: 'about', label: t.navAbout, href: '#about' },
    { id: 'services', label: t.navServices, href: '#services' },
    { id: 'health-check', label: t.navHealthCheck, href: '#health-check' },
    { id: 'ai-assistant', label: t.navAssistant, href: '#ai-assistant' },
    { id: 'doctors', label: t.navDoctors, href: '#doctors' },
    { id: 'contact', label: t.navContact, href: '#contact' },
  ];

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = () => setMobileOpen(false);

  return (
    <>
      <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="container navbar-inner">
          <a href="#home" aria-label="SetHealth AI Home">
            <Logo />
          </a>

          <nav aria-label="Primary navigation">
            <ul className="nav-links">
              {navItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    className={`nav-link ${activeSection === item.id ? 'active' : ''}`}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-actions">
            <LanguageSelector compact />
            {currentUser ? (
              <>
                <button
                  id="nav-dashboard-btn"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onOpenDashboard}
                >
                  <LayoutDashboard size={15} />
                  {currentUser.role === 'admin' ? 'Admin' : 'Dashboard'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onLogout}
                  aria-label="Logout"
                >
                  <LogOut size={15} />
                </button>
              </>
            ) : (
              <>
                <button
                  id="nav-login-btn"
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => onOpenAuth('login')}
                >
                  {t.login}
                </button>
                <button
                  id="nav-signup-btn"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenAuth('signup')}
                >
                  {t.signUp}
                </button>
              </>
            )}
          </div>

          <button
            id="mobile-menu-toggle"
            type="button"
            className="mobile-menu-btn"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <div
        className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      >
        <div
          className="mobile-drawer-panel"
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ padding: '4px 10px 10px' }}>
            <LanguageSelector />
          </div>
          {navItems.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="mobile-nav-link"
              onClick={handleNavClick}
            >
              {item.label}
            </a>
          ))}
          <div className="mobile-drawer-actions">
            {currentUser ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenDashboard();
                  }}
                >
                  {currentUser.role === 'admin' ? 'Admin Panel' : 'Dashboard'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                >
                  {t.login}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                >
                  {t.signUp}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
