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
  const [currentView, setCurrentView] = useState(getViewFromLocation);

  // Strip stale subpaths (e.g. removed /skills) or legacy # hashes and sync browser back/forward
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

      {/* Top Navigation Header */}
      <Navbar
        profile={profile}
        onNavigate={handleNavigate}
        currentView={currentView}
      />

      {currentView === 'projects' ? (
        <ProjectsPage projects={projects} />
      ) : (
        <>
          {/* 1. Full-Bleed Editorial Hero Section */}
          <Hero profile={profile} />

          <div className="main-content">
            {/* 2. Projects Section */}
            <ProjectsGrid
              projects={projects}
              onNavigateProjects={() => handleNavigate('projects')}
            />

            {/* 3. Skills Section */}
            <SkillsSection skills={skills} />

            {/* 4. Training Timeline */}
            <ExperienceTimeline experience={experience} />

            {/* 5. Knowledge Path (Education Roadmap) */}
            <EducationSection education={education} />
          </div>
        </>
      )}

      {/* Page Footer */}
      <Footer profile={profile} showHorizon={currentView === 'home'} />
    </div>
  );
}
