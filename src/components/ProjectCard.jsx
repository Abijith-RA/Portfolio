import { ExternalLink, GraduationCap, Building2, Sparkles, UserCheck } from 'lucide-react';
import { GithubIcon } from './Icons';
import { useScrollReveal } from '../hooks/useScrollReveal';

function getTypeIcon(typeStr = '') {
  const t = typeStr.toLowerCase();
  if (t.includes('college') || t.includes('academic') || t.includes('university')) {
    return <GraduationCap size={12} />;
  }
  if (t.includes('company') || t.includes('work') || t.includes('industry')) {
    return <Building2 size={12} />;
  }
  if (t.includes('research') || t.includes('ai') || t.includes('ml')) {
    return <Sparkles size={12} />;
  }
  return <UserCheck size={12} />;
}

export default function ProjectCard({ project, index = 0 }) {
  const reveal = useScrollReveal({
    direction: 'up',
    delay: (index % 3) * 90,
    duration: 500
  });

  const githubUrl = project.github || project.github_url || project.repo_url;
  const demoUrl = project.link || project.demo_url || project.live_url || project.url;
  const typeLabel = project.project_type || project.status || project.context || project.type;
  const hasCustomImage = Boolean(project.image_url && String(project.image_url).trim() !== '');

  return (
    <article
      ref={reveal.ref}
      style={reveal.style}
      className={`project-showcase-card ${hasCustomImage ? 'has-image' : 'no-image'}`}
    >
      {hasCustomImage && (
        <div className="project-showcase-media">
          <img
            src={project.image_url}
            alt={project.title}
            className="project-showcase-img"
            loading="lazy"
          />
        </div>
      )}

      <div className="project-showcase-body">
        <div className="project-showcase-top">
          <div className="project-showcase-meta">
            <span className="card-category">{project.category || 'Project'}</span>
            {typeLabel && (
              <span className="project-type-chip">
                {getTypeIcon(typeLabel)}
                <span>{typeLabel}</span>
              </span>
            )}
            {project.start_year && (
              <span className="project-year-inline">{project.start_year}</span>
            )}
          </div>
        </div>

        <h3 className="card-title">{project.title}</h3>
        <p className="card-description">{project.description}</p>

        <div className="project-showcase-footer">
          {Array.isArray(project.tech_stack) && project.tech_stack.length > 0 && (
            <div className="tech-stack-container">
              {project.tech_stack.map((tech, idx) => (
                <span key={idx} className="tech-pill">
                  {tech}
                </span>
              ))}
            </div>
          )}

          {(githubUrl || demoUrl) && (
            <div className="card-actions">
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-btn-outline"
                  aria-label="View Source Code"
                >
                  <GithubIcon size={15} />
                  <span>Source Code</span>
                </a>
              )}
              {demoUrl && (
                <a
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-btn-primary"
                  aria-label="View Live Demo"
                >
                  <ExternalLink size={15} />
                  <span>Live Demo</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
