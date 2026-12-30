import { useState, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import ProjectCard from './ProjectCard';
import SectionWrapper from './SectionWrapper';
import { useInteractiveText } from '../hooks/useInteractiveText';

export default function ProjectsGrid({ projects, onNavigateProjects }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { styleProps: headingStyleProps } = useInteractiveText(12, 6);

  // Show featured projects on the main page when any are marked featured; otherwise show all
  const homeProjects = useMemo(() => {
    if (!projects || !Array.isArray(projects)) return [];
    const featured = projects.filter((p) => p.featured);
    return featured.length > 0 ? featured : projects;
  }, [projects]);

  // Extract unique categories dynamically from projects list
  const categories = useMemo(() => {
    const set = new Set(homeProjects.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [homeProjects]);

  // Filter projects by active tab selection
  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return homeProjects;
    return homeProjects.filter((p) => p.category === selectedCategory);
  }, [homeProjects, selectedCategory]);

  if (!homeProjects || homeProjects.length === 0) {
    return null;
  }

  return (
    <SectionWrapper id="projects">
      <div className="section-header">
        <h2 className="section-title" {...headingStyleProps}>
          Featured Projects
        </h2>
      </div>

      {/* Category Filter Tabs */}
      {categories.length > 2 && (
        <div className="category-tabs">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`tab-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              <span>{cat}</span>
            </button>
          ))}
        </div>
      )}

      {/* Responsive Auto-Fit Projects Grid */}
      <div className="projects-auto-grid">
        {filteredProjects.map((project, idx) => (
          <ProjectCard key={project.id || project.title} project={project} index={idx} />
        ))}
      </div>

      {/* Explore All Projects CTA Button */}
      {onNavigateProjects && (
        <div className="section-cta-row">
          <button
            type="button"
            className="btn-secondary-glass"
            onClick={onNavigateProjects}
          >
            <span>Explore All Projects</span>
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </SectionWrapper>
  );
}
