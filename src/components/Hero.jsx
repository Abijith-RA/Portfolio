/**
 * ==============================================================================
 * Hero Section Component (src/components/Hero.jsx)
 * ==============================================================================
 * Purpose: Elevated monochrome studio portrait with progressive blur fade,
 *          concise opening intro, first-scroll inline About reveal, and jumps.
 * ==============================================================================
 */

import { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import NeuralBackground from './NeuralBackground';

export default function Hero({ profile }) {
  const [showMoreAbout, setShowMoreAbout] = useState(false);
  const isOpenRef = useRef(false);
  const lockScrollUntilRef = useRef(0);
  const leftHeroTopRef = useRef(false);
  const touchStartYRef = useRef(null);

  const activeProfile =
    profile && (profile.name || profile.title || profile.bio)
      ? profile
      : {
          name: 'ABIJITH R A',
          title: 'AI/ML Engineer',
          bio: "I'm an AI/ML engineer in training with a long-standing passion for computers. A self-learner who is always eager to pick up new skills, I'm putting consistent effort into machine learning and building projects as I learn.",
          about: ''
        };

  const aboutParagraphs = activeProfile.about
    ? String(activeProfile.about)
        .trim()
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const updateAboutOpen = (next) => {
    isOpenRef.current = next;
    setShowMoreAbout(next);
  };

  useEffect(() => {
    if (aboutParagraphs.length === 0) return undefined;

    const handleWheel = (e) => {
      const y = window.scrollY;
      const now = performance.now();

      if (y <= 14 && e.deltaY > 4 && !isOpenRef.current) {
        e.preventDefault();
        updateAboutOpen(true);
        lockScrollUntilRef.current = now + 550;
        return;
      }

      if (y <= 14 && e.deltaY > 0 && now < lockScrollUntilRef.current) {
        e.preventDefault();
        return;
      }

      if (y <= 4 && e.deltaY < -6 && isOpenRef.current && now >= lockScrollUntilRef.current) {
        updateAboutOpen(false);
      }
    };

    const handleTouchStart = (e) => {
      if (window.scrollY <= 14 && !isOpenRef.current && e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      } else {
        touchStartYRef.current = null;
      }
    };

    const handleTouchMove = (e) => {
      if (touchStartYRef.current === null || e.touches.length !== 1) return;
      const dy = touchStartYRef.current - e.touches[0].clientY;
      if (dy > 16 && window.scrollY <= 14 && !isOpenRef.current) {
        e.preventDefault();
        updateAboutOpen(true);
        lockScrollUntilRef.current = performance.now() + 550;
        touchStartYRef.current = null;
      }
    };

    const handleScroll = () => {
      const y = window.scrollY;
      if (y >= 48) {
        leftHeroTopRef.current = true;
      } else if (y <= 4 && leftHeroTopRef.current) {
        leftHeroTopRef.current = false;
        if (isOpenRef.current) {
          updateAboutOpen(false);
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [aboutParagraphs.length]);

  const scrollToSection = (id) => {
    lockScrollUntilRef.current = 0;
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="hero" className="hero-container">
      {/* Lifted monochrome portrait background with progressive edge blur */}
      <div className="hero-portrait-layer" aria-hidden="true">
        <img
          src="/images/hero-portrait.jpg?v=12"
          alt=""
          className="hero-portrait-img"
          loading="eager"
          decoding="async"
        />
        <div className="hero-portrait-blur-veil" />
        <div className="hero-portrait-scrim" />
      </div>

      {/* Subtle monochrome atmospheric network & architectural grid */}
      <div className="hero-grid-overlay" aria-hidden="true" />
      <div className="hero-ambient-glow" aria-hidden="true" />
      <div className="hero-neural-mask" aria-hidden="true">
        <NeuralBackground density="low" opacity={0.22} />
      </div>

      {/* Editorial Frame Directly Over Blurred Dark Gradient */}
      <div className="hero-editorial-frame">
        <div className="hero-identity-band">
          {activeProfile.name && <h1 className="hero-name">{activeProfile.name}</h1>}
          {activeProfile.title && <h2 className="hero-title">{activeProfile.title}</h2>}
        </div>

        <div className="hero-lower-column">
          {activeProfile.bio && <p className="hero-bio">{activeProfile.bio}</p>}

          {aboutParagraphs.length > 0 && (
            <div
              className={`hero-more-about-wrap ${showMoreAbout ? 'is-open' : ''}`}
              aria-hidden={!showMoreAbout}
            >
              <div className="hero-more-about">
                {aboutParagraphs.map((para, idx) => (
                  <p key={idx} className="hero-more-about-text">
                    {para}
                  </p>
                ))}
              </div>
            </div>
          )}

          <div className="hero-section-jumps">
            {aboutParagraphs.length > 0 && (
              <button
                type="button"
                className={`hero-jump-link hero-about-toggle ${showMoreAbout ? 'is-open' : ''}`}
                onClick={() => updateAboutOpen(!isOpenRef.current)}
                aria-expanded={showMoreAbout}
              >
                <span>{showMoreAbout ? 'Hide About' : 'More About Me'}</span>
                {showMoreAbout ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('projects')}
            >
              <span>Projects</span>
              <ArrowUpRight size={13} />
            </button>
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('skills')}
            >
              <span>Skills</span>
              <ArrowUpRight size={13} />
            </button>
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('experience')}
            >
              <span>Training</span>
              <ArrowUpRight size={13} />
            </button>
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('education')}
            >
              <span>Knowledge Path</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
