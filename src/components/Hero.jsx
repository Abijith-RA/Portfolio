/**
 * ==============================================================================
 * Hero Section Component (src/components/Hero.jsx)
 * ==============================================================================
 * Purpose: Minimal, editorial obsidian hero driven by content/profile.md.
 * ==============================================================================
 */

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

  return (
    <section id="hero" className="hero-container">
      {/* Subtle monochrome atmospheric network & architectural grid */}
      <div className="hero-grid-overlay" aria-hidden="true" />
      <NeuralBackground density="high" opacity={0.42} />

      <div className="hero-content">
        {activeProfile.name && <h1 className="hero-name">{activeProfile.name}</h1>}
        {activeProfile.title && <h2 className="hero-title">{activeProfile.title}</h2>}
        {activeProfile.bio && <p className="hero-bio">{activeProfile.bio}</p>}
      </div>
    </section>
  );
}
