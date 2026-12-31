/**
 * ==============================================================================
 * Navigation Bar Component (src/components/Navbar.jsx)
 * ==============================================================================
 * Purpose: Minimal obsidian header with brand identity, subtle social/contact
 *          icon links driven by content/profile.md, and live scroll progress rail.
 * ==============================================================================
 */

import { useState, useEffect } from 'react';
import { Mail, ArrowLeft } from 'lucide-react';
import { GithubIcon, LinkedinIcon } from './Icons';

export default function Navbar({ profile, onNavigate, currentView = 'home' }) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);

      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setScrollProgress(Math.min(100, Math.max(0, (y / docHeight) * 100)));
      } else {
        setScrollProgress(0);
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentView]);

  const handleBrandClick = (e) => {
    e.preventDefault();
    if (currentView !== 'home' && onNavigate) {
      onNavigate('home', '#hero');
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const githubUrl = profile?.github || profile?.github_url || '';
  const linkedinUrl = profile?.linkedin || profile?.linkedin_url || '';
  const emailRaw = profile?.email || '';
  const emailUrl = emailRaw
    ? emailRaw.startsWith('mailto:')
      ? emailRaw
      : `mailto:${emailRaw}`
    : '';

  return (
    <nav className={`navbar-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="nav-container">
        {/* Left: Back Button (on subpages) + Brand Mark */}
        <div className="nav-left-group">
          {currentView !== 'home' && onNavigate && (
            <button
              type="button"
              className="nav-back-btn"
              onClick={() => onNavigate('home', '#hero')}
              aria-label="Back to portfolio"
              title="Back to portfolio"
            >
              <ArrowLeft size={16} />
            </button>
          )}

          <a href="/" className="nav-brand" onClick={handleBrandClick}>
            <div className="brand-icon">
              <img
                src="/favicon.png?v=2"
                alt="AbijithRA Logo"
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '4px',
                  objectFit: 'cover',
                  filter: 'grayscale(100%) contrast(1.15)'
                }}
              />
            </div>
            <span className="brand-text">
              {profile?.name ? profile.name.toUpperCase() : 'PORTFOLIO'}
            </span>
          </a>
        </div>

        {/* Right: Minimal Monochrome Quick-Connect Icons */}
        <div className="nav-icon-links">
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nav-icon-btn"
              aria-label="GitHub"
              title="GitHub"
            >
              <GithubIcon size={16} />
            </a>
          )}
          {linkedinUrl && (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nav-icon-btn"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <LinkedinIcon size={16} />
            </a>
          )}
          {emailUrl && (
            <a
              href={emailUrl}
              className="nav-icon-btn"
              aria-label="Email"
              title={emailRaw}
            >
              <Mail size={16} />
            </a>
          )}
        </div>
      </div>

      {/* Razor-thin live scroll progress indicator */}
      <div className="nav-scroll-track" aria-hidden="true">
        <div className="nav-scroll-fill" style={{ width: `${scrollProgress}%` }} />
      </div>
    </nav>
  );
}
