import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { usePortfolioData } from './hooks/usePortfolioData';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProjectsGrid from './components/ProjectsGrid';
import ProjectsPage from './components/ProjectsPage';
import SkillsSection from './components/SkillsSection';
import ExperienceTimeline from './components/ExperienceTimeline';
import EducationSection from './components/EducationSection';
import Footer from './components/Footer';

import './App.css';

const ScrollCharacter = lazy(() => import('./components/ScrollCharacter'));

function getViewFromLocation() {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash;
  if (path === '/projects' || hash === '#/projects') return 'projects';
  return 'home';
}

export default function App() {
  // Route view state ('home' | 'projects') synced with clean History API pathnames
  const [currentView, setCurrentView] = useState(getViewFromLocation);

  // Strip stale paths (including removed /skills) or legacy # hashes on mount and sync popstate
  useEffect(() => {
    const syncCleanUrl = () => {
      const nextView = getViewFromLocation();
      const expectedPath = nextView === 'home' ? '/' : `/${nextView}`;
      if (window.location.pathname !== expectedPath || window.location.hash) {
        window.history.replaceState(null, '', expectedPath);
      }
      return nextView;
    };

    syncCleanUrl();

    const handlePopState = () => {
      const nextView = syncCleanUrl();
      setCurrentView(nextView);
      if (nextView !== 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Programmatic clean-URL navigation handler (no # symbols in address bar)
  const handleNavigate = useCallback((view, targetSelector) => {
    if (view === 'projects') {
      setCurrentView('projects');
      if (window.location.pathname !== '/projects' || window.location.hash) {
        window.history.pushState(null, '', '/projects');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setCurrentView('home');
      if (window.location.pathname !== '/' || window.location.hash) {
        window.history.pushState(null, '', '/');
      }
      if (targetSelector && targetSelector !== '#hero') {
        setTimeout(() => {
          const targetEl = document.querySelector(targetSelector);
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 50);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, []);

  // Load portfolio data directly from editable content/*.md files
  const {
    profile,
    projects,
    skills,
    experience,
    education
  } = usePortfolioData();

  return (
    <div className="portfolio-app">
      {/* Scroll-Choreographed 3D Companion */}
      <Suspense fallback={null}>
        <ScrollCharacter currentView={currentView} />
      </Suspense>

      {/* Top Navigation Header with View Routing */}
      <Navbar
        profile={profile}
        onNavigate={handleNavigate}
        currentView={currentView}
      />

      {/* Dynamic View Rendering: Projects Page vs Full Home Portfolio */}
      {currentView === 'projects' ? (
        <ProjectsPage
          projects={projects}
          onNavigateHome={() => handleNavigate('home', '#hero')}
        />
      ) : (
        <>
          {/* 1. Full-Bleed Editorial Hero Section */}
          <Hero profile={profile} />

          <div className="main-content">
            {/* 2. Learning Journey Roadmap */}
            <EducationSection education={education} />

            {/* 3. Featured Projects Grid */}
            <ProjectsGrid
              projects={projects}
              onNavigateProjects={() => handleNavigate('projects')}
            />

            {/* 4. Skills & Proficiencies Overview */}
            <SkillsSection skills={skills} />

            {/* 5. Career Experience Timeline */}
            <ExperienceTimeline experience={experience} />
          </div>
        </>
      )}

      {/* Page Footer */}
      <Footer profile={profile} />
    </div>
  );
}
