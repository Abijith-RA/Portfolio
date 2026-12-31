import { useState, useMemo } from 'react';
import { FolderGit2, Box, Layers } from 'lucide-react';
import ProjectCard from './ProjectCard';

function formatTypeLabel(val) {
  if (!val || typeof val !== 'string') return 'Personal Project';
  const trimmed = val.trim();
  const lower = trimmed.toLowerCase();

  if (lower.includes('college') || lower.includes('academic') || lower.includes('university') || lower.includes('degree') || lower.includes('school')) {
    return 'College Project';
  }
  if (lower.includes('company') || lower.includes('work') || lower.includes('corporate') || lower.includes('industry') || lower.includes('client') || lower.includes('job') || lower.includes('professional')) {
    return 'Company Project';
  }
  if (lower.includes('research') || lower.includes('lab') || lower.includes('paper')) {
    return 'Research Project';
  }
  if (lower.includes('personal') || lower.includes('self')) {
    return 'Personal Project';
  }

  return trimmed.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());
}

export default function ProjectsPage({ projects = [] }) {
  const [selectedType, setSelectedType] = useState('All');

  const allProjects = useMemo(() => {
    return Array.isArray(projects) ? projects : [];
  }, [projects]);

  const projectTypes = useMemo(() => {
    const typesSet = new Set(
      allProjects.map((p) => formatTypeLabel(p.project_type || p.status || p.context || p.type)).filter(Boolean)
    );
    return ['All', ...Array.from(typesSet)];
  }, [allProjects]);

  const filteredProjects = useMemo(() => {
    return allProjects.filter((project) => {
      const pType = formatTypeLabel(project.project_type || project.status || project.context || project.type);
      return selectedType === 'All' || pType === selectedType;
    });
  }, [allProjects, selectedType]);

  return (
    <div className="projects-page-wrapper">
      {projectTypes.length > 1 && (
        <header className="projects-page-header">
          <div className="projects-header-container">
            <div className="projects-controls-bar">
              <div className="skills-category-tabs">
                {projectTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={`skills-tab-btn ${selectedType === type ? 'is-active' : ''}`}
                    onClick={() => setSelectedType(type)}
                  >
                    {type === 'All' ? <Box size={14} /> : <Layers size={14} />}
                    <span>{type}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </header>
      )}

      <main className="projects-page-content" style={projectTypes.length <= 1 ? { paddingTop: '2.5rem' } : undefined}>
        <div className="projects-page-grid-container">
          {filteredProjects.length === 0 ? (
            <div className="skills-empty-state">
              <FolderGit2 size={48} className="empty-icon" />
              <h3>No projects found in this category</h3>
              <p>Select another project filter tab above to view projects.</p>
              <button
                className="btn-primary-glow"
                onClick={() => setSelectedType('All')}
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="projects-auto-grid">
              {filteredProjects.map((project, idx) => (
                <ProjectCard key={project.id || project.title} project={project} index={idx} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
