import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { usePortfolioData } from './hooks/usePortfolioData';

import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProjectsGrid from './components/ProjectsGrid';
import ProjectsPage from './components/ProjectsPage';
import SkillsSection from './components/SkillsSection';
import SkillsPage from './components/SkillsPage';
import ExperienceTimeline from './components/ExperienceTimeline';
import EducationSection from './components/EducationSection';
import Footer from './components/Footer';

import './App.css';

const ScrollCharacter = lazy(() => import('./components/ScrollCharacter'));

export default function App() {
  // Route view state ('home' | 'skills' | 'projects') synced with hash location
  const [currentView, setCurrentView] = useState(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#/skills') return 'skills';
      if (window.location.hash === '#/projects') return 'projects';
    }
    return 'home';
  });

  // Handle hash changes (e.g. browser back/forward buttons or direct links)
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#/skills') {
        setCurrentView('skills');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (window.location.hash === '#/projects') {
        setCurrentView('projects');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (currentView !== 'home') {
        setCurrentView('home');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentView]);

  // Programmatic navigation handler
  const handleNavigate = useCallback((view, targetHash) => {
    if (view === 'skills') {
      setCurrentView('skills');
      window.location.hash = '#/skills';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'projects') {
      setCurrentView('projects');
      window.location.hash = '#/projects';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setCurrentView('home');
      if (targetHash) {
        window.location.hash = targetHash;
        setTimeout(() => {
          const targetEl = document.querySelector(targetHash);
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

      {/* Dynamic View Rendering: Skills Page vs Projects Page vs Full Home Portfolio */}
      {currentView === 'skills' ? (
        <SkillsPage
          skills={skills}
          onNavigateHome={() => handleNavigate('home', '#hero')}
        />
      ) : currentView === 'projects' ? (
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
            <SkillsSection
              skills={skills}
              onNavigateSkills={() => handleNavigate('skills')}
            />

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
