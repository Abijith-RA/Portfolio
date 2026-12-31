import { useState, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import ProjectCard from './ProjectCard';
import SectionWrapper from './SectionWrapper';
import { useInteractiveText } from '../hooks/useInteractiveText';

export default function ProjectsGrid({ projects, onNavigateProjects }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const { styleProps: headingStyleProps } = useInteractiveText(12, 6);

  const homeProjects = useMemo(() => {
    if (!projects || !Array.isArray(projects)) return [];
    const featured = projects.filter((p) => p.featured);
    return featured.length > 0 ? featured : projects;
  }, [projects]);

  const categories = useMemo(() => {
    const set = new Set(homeProjects.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [homeProjects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return homeProjects;
    return homeProjects.filter((p) => p.category === selectedCategory);
  }, [homeProjects, selectedCategory]);

  if (!homeProjects || homeProjects.length === 0) {
    return null;
  }

  return (
    <SectionWrapper id="projects">
      <div className="projects-section-head">
        <h2 className="section-title" {...headingStyleProps}>
          What I've Built
        </h2>

        {onNavigateProjects && (
          <button
            type="button"
            className="projects-side-btn"
            onClick={onNavigateProjects}
          >
            <span>All Projects</span>
            <ArrowRight size={15} />
          </button>
        )}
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

      {/* Projects List */}
      <div className="projects-auto-grid">
        {filteredProjects.map((project, idx) => (
          <ProjectCard key={project.id || project.title} project={project} index={idx} />
        ))}
      </div>
    </SectionWrapper>
  );
}
