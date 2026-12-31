/**
 * ==============================================================================
 * Hero Section Component (src/components/Hero.jsx)
 * ==============================================================================
 * Purpose: Elevated monochrome studio portrait with progressive blur fade and
 *          translucent frosted-obsidian editorial glass panel.
 * ==============================================================================
 */

import { ArrowUpRight } from 'lucide-react';
import NeuralBackground from './NeuralBackground';

export default function Hero({ profile }) {
  const activeProfile =
    profile && (profile.name || profile.title || profile.bio)
      ? profile
      : {
          name: 'ABIJITH R A',
          title: 'Machine Learning Enthusiast',
          bio: 'Aspiring AI/ML professional passionate about developing intelligent, data-driven solutions. Skilled in machine learning, deep learning, and Python, with a strong focus on building practical models.'
        };

  const scrollToSection = (id) => {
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
      <NeuralBackground density="low" opacity={0.22} />

      {/* Editorial Frame Directly Over Blurred Dark Gradient */}
      <div className="hero-editorial-frame">
        <div className="hero-identity-band">
          {activeProfile.name && <h1 className="hero-name">{activeProfile.name}</h1>}
          {activeProfile.title && <h2 className="hero-title">{activeProfile.title}</h2>}
        </div>

        <div className="hero-lower-column">
          {activeProfile.bio && <p className="hero-bio">{activeProfile.bio}</p>}

          <div className="hero-section-jumps">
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
              <span>Experience</span>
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
