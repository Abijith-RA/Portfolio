/**
 * ==============================================================================
 * Hero Section Component (src/components/Hero.jsx)
 * ==============================================================================
 * Purpose: Pure monumental obsidian editorial split layout driven by content/profile.md.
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
      {/* Subtle monochrome atmospheric network & architectural grid */}
      <div className="hero-grid-overlay" aria-hidden="true" />
      <div className="hero-ambient-glow" aria-hidden="true" />
      <NeuralBackground density="low" opacity={0.18} />

      <div className="hero-editorial-frame">
        {/* Top Band: Monumental Display Typography */}
        <div className="hero-identity-band">
          {activeProfile.name && <h1 className="hero-name">{activeProfile.name}</h1>}
          {activeProfile.title && <h2 className="hero-title">{activeProfile.title}</h2>}
        </div>

        {/* Full-Width Architectural Hairline */}
        <div className="hero-hairline" aria-hidden="true" />

        {/* Bottom Band: Asymmetric Bio & Navigation Split */}
        <div className="hero-lower-split">
          {activeProfile.bio && <p className="hero-bio">{activeProfile.bio}</p>}

          <div className="hero-section-jumps">
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('education')}
            >
              <span>Knowledge Path</span>
              <ArrowUpRight size={14} />
            </button>
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('projects')}
            >
              <span>Projects</span>
              <ArrowUpRight size={14} />
            </button>
            <button
              type="button"
              className="hero-jump-link"
              onClick={() => scrollToSection('skills')}
            >
              <span>Skill Arena</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
