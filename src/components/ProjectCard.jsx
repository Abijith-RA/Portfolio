import { useState, useRef } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { GithubIcon } from './Icons';
import { useScrollReveal } from '../hooks/useScrollReveal';

export default function ProjectCard({ project, index = 0 }) {
  const cardRef = useRef(null);
  const [spotlight, setSpotlight] = useState({ x: 0, y: 0, active: false });

  // Clean staggered entrance reveal
  const direction = 'up';
  const delay = (index % 3) * 90;
  const reveal = useScrollReveal({ direction, delay, duration: 500 });

  const combinedRef = (node) => {
    cardRef.current = node;
    reveal.ref.current = node;
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    setSpotlight({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true
    });
  };

  const handleMouseLeave = () => {
    setSpotlight((prev) => ({ ...prev, active: false }));
  };

  return (
    <article
      ref={combinedRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={reveal.style}
      className={`project-card-3d ${spotlight.active ? 'hovered' : ''}`}
    >
      {/* Subtle monochrome spotlight on steady card */}
      <div
        className="card-spotlight-overlay"
        style={{
          background: spotlight.active
            ? `radial-gradient(360px circle at ${spotlight.x}px ${spotlight.y}px, rgba(255, 255, 255, 0.065), transparent 70%)`
            : 'none',
          opacity: spotlight.active ? 1 : 0
        }}
      />

      {/* Card Header Image / Visual */}
      <div className="card-image-wrapper">
        <img
          src={project.image_url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop'}
          alt={project.title}
          className="card-image"
          loading="lazy"
        />
        <div className="card-image-overlay" />

        {/* Status Badge */}
        {project.status && (
          <span className="card-status-badge">
            <Sparkles size={12} />
            <span>{project.status}</span>
          </span>
        )}
      </div>

      {/* Card Content Body */}
      <div className="card-body">
        <div className="card-meta">
          <span className="card-category">{project.category || 'AI / ML Project'}</span>
        </div>

        <h3 className="card-title">{project.title}</h3>
        <p className="card-description">{project.description}</p>

        {/* Tech Stack Pills */}
        {Array.isArray(project.tech_stack) && project.tech_stack.length > 0 && (
          <div className="tech-stack-container">
            {project.tech_stack.map((tech, idx) => (
              <span key={idx} className="tech-pill">
                {tech}
              </span>
            ))}
          </div>
        )}

        {/* Action Links */}
        <div className="card-actions">
          {(project.github || project.github_url || project.repo_url) && (
            <a
              href={project.github || project.github_url || project.repo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-btn-outline"
              aria-label="View Source Code"
            >
              <GithubIcon size={16} />
              <span>Source</span>
            </a>
          )}
          {(project.link || project.demo_url || project.live_url || project.url) && (
            <a
              href={project.link || project.demo_url || project.live_url || project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-btn-primary"
              aria-label="View Live Demo"
            >
              <ExternalLink size={16} />
              <span>Demo</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
