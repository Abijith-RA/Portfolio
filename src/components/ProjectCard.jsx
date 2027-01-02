import { ArrowUpRight, ExternalLink, FolderGit2 } from 'lucide-react';
import { GithubIcon } from './Icons';
import { useScrollReveal } from '../hooks/useScrollReveal';

export default function ProjectCard({ project, index = 0, disableReveal = false }) {
  const reveal = useScrollReveal({
    direction: 'up',
    delay: (index % 3) * 80,
    duration: 450
  });

  const githubUrl = project.github || project.github_url || project.repo_url;
  const repoLinks =
    Array.isArray(project.repos) && project.repos.length > 0
      ? project.repos
      : githubUrl
        ? [{ label: 'Source Code', url: githubUrl }]
        : [];
  const demoUrl = project.link || project.demo_url || project.live_url || project.url;
  const demoLabel = project.linkLabel || 'Live Demo';
  const typeLabel = project.project_type || project.status || project.context || project.type;
  const hasCustomImage = Boolean(project.image_url && String(project.image_url).trim() !== '');
  const techStack = Array.isArray(project.tech_stack) ? project.tech_stack : [];

  return (
    <article
      ref={disableReveal ? undefined : reveal.ref}
      style={disableReveal ? undefined : reveal.style}
      className="project-simple-card"
    >
      <header className="project-card-topbar">
        <div className="project-card-eyebrow">
          <FolderGit2 size={13} className="project-card-icon" aria-hidden="true" />
          <span>{project.category || 'Project'}</span>
          {typeLabel && (
            <>
              <span className="project-card-sep" aria-hidden="true">/</span>
              <span className="project-card-type">{typeLabel}</span>
            </>
          )}
        </div>
        {project.start_year && (
          <span className="project-simple-year">{project.start_year}</span>
        )}
      </header>

      {hasCustomImage && (
        <div className="project-simple-media">
          <img
            src={project.image_url}
            alt={project.title}
            className="project-simple-img"
            loading="lazy"
          />
        </div>
      )}

      <div className="project-simple-body">
        <h3 className="project-simple-title">{project.title}</h3>
        <p className="project-simple-desc">{project.description}</p>
      </div>

      {(techStack.length > 0 || repoLinks.length > 0 || demoUrl) && (
        <footer className="project-simple-footer">
          {techStack.length > 0 && (
            <div className="project-simple-tags">
              {techStack.map((tech, idx) => (
                <span key={idx} className="project-simple-tag">
                  {tech}
                </span>
              ))}
            </div>
          )}

          {(repoLinks.length > 0 || demoUrl) && (
            <div className="project-simple-actions">
              {repoLinks.map((repo, idx) => (
                <a
                  key={repo.url || idx}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-link-btn"
                  aria-label={`View ${repo.label}`}
                >
                  <GithubIcon size={14} />
                  <span>{repo.label}</span>
                  <ArrowUpRight size={13} />
                </a>
              ))}
              {demoUrl && (
                <a
                  href={demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="project-link-btn is-primary"
                  aria-label={demoLabel}
                >
                  <ExternalLink size={14} />
                  <span>{demoLabel}</span>
                  <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          )}
        </footer>
      )}
    </article>
  );
}
