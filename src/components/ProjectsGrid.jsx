import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import ProjectCard from './ProjectCard';
import SectionWrapper from './SectionWrapper';
import { useInteractiveText } from '../hooks/useInteractiveText';

export default function ProjectsGrid({ projects, onNavigateProjects }) {
  const { styleProps: headingStyleProps } = useInteractiveText(12, 6);

  const homeProjects = useMemo(() => {
    if (!projects || !Array.isArray(projects)) return [];
    const featured = projects.filter((p) => p.featured);
    const list = featured.length > 0 ? featured : projects;
    return list.slice(0, 3);
  }, [projects]);

  if (!homeProjects || homeProjects.length === 0) {
    return null;
  }

  const totalCount = Array.isArray(projects) ? projects.length : homeProjects.length;
  const hiddenCount = Math.max(0, totalCount - homeProjects.length);

  const gridCountClass =
    homeProjects.length === 1
      ? 'is-single'
      : homeProjects.length === 2
        ? 'is-pair'
        : 'is-trio';

  return (
    <SectionWrapper id="projects">
      <div className="projects-section-head">
        <h2 className="section-title" {...headingStyleProps}>
          What I've Built
        </h2>

        {onNavigateProjects && (
          <div className="projects-head-right">
            <span className="projects-head-wing" aria-hidden="true" />
            <button
              type="button"
              className="projects-side-btn"
              onClick={onNavigateProjects}
            >
              <span>{hiddenCount > 0 ? `Explore All ${totalCount}` : 'All Projects'}</span>
              {hiddenCount > 0 && (
                <span className="projects-btn-badge">+{hiddenCount} more</span>
              )}
              <ArrowRight size={14} className="projects-btn-arrow" />
            </button>
          </div>
        )}
      </div>

      {/* Top 3 Featured Projects in One Row; Full Catalog on /projects */}
      <div className={`projects-auto-grid ${gridCountClass}`}>
        {homeProjects.map((project, idx) => (
          <ProjectCard key={project.id || project.title} project={project} index={idx} />
        ))}
      </div>
    </SectionWrapper>
  );
}
