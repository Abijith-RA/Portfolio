/**
 * ==============================================================================
 * Interactive Education & Skills Roadmap (src/components/EducationSection.jsx)
 * ==============================================================================
 * Purpose: Renders chronological academic & training milestones with per-stage
 *          acquired skills from content/education.md in a connected roadmap layout.
 * ==============================================================================
 */

import { useState, useEffect } from 'react';
import { GraduationCap, Calendar, CheckCircle2, ChevronDown, ChevronUp, Sparkles, Building2 } from 'lucide-react';
import SectionWrapper from './SectionWrapper';
import { useInteractiveText } from '../hooks/useInteractiveText';
import { use3DTiltCard } from '../hooks/use3DTiltCard';
import { useScrollReveal } from '../hooks/useScrollReveal';

function parseSkillEntry(skillText = '') {
  const colonIdx = skillText.indexOf(':');
  if (colonIdx > 0 && colonIdx < skillText.length - 1) {
    return {
      label: skillText.slice(0, colonIdx).trim(),
      detail: skillText.slice(colonIdx + 1).trim()
    };
  }
  return { label: null, detail: skillText.trim() };
}

function RoadmapMilestoneCard({
  item,
  index,
  isActive,
  isExpanded,
  onSelect,
  onToggleExpand
}) {
  const [showAllSkills, setShowAllSkills] = useState(false);
  const { isHovered, tiltProps } = use3DTiltCard(3, 4);
  const reveal = useScrollReveal({
    direction: index % 2 === 0 ? 'left' : 'right',
    delay: (index % 4) * 80,
    duration: 500
  });

  const combinedRef = (node) => {
    tiltProps.ref.current = node;
    reveal.ref.current = node;
  };

  const combinedStyle = {
    ...tiltProps.style,
    opacity: reveal.style.opacity,
    transform: reveal.isVisible ? tiltProps.style.transform : reveal.style.transform,
    transition: reveal.isVisible ? tiltProps.style.transition : reveal.style.transition,
    willChange: reveal.style.willChange
  };

  const sideClass = index % 2 === 0 ? 'roadmap-item-left' : 'roadmap-item-right';

  return (
    <div
      className={`roadmap-item ${sideClass} ${isActive ? 'is-active' : ''}`}
      onMouseEnter={onSelect}
    >
      {/* Center Milestone Node */}
      <button
        type="button"
        className={`roadmap-node ${item.isOngoing ? 'is-ongoing' : 'is-completed'} ${isActive ? 'is-active' : ''}`}
        onClick={onSelect}
        aria-label={`Select ${item.degree}`}
      >
        <GraduationCap size={16} />
      </button>

      {/* Horizontal Branch Connector */}
      <span className="roadmap-branch" aria-hidden="true" />

      {/* Milestone Content Card */}
      <article
        ref={combinedRef}
        onMouseMove={tiltProps.onMouseMove}
        onMouseLeave={tiltProps.onMouseLeave}
        onClick={onSelect}
        style={combinedStyle}
        className={`roadmap-card ${isHovered ? 'hovered' : ''} ${isActive ? 'is-active' : ''}`}
      >
        <div className="roadmap-card-top">
          <div className="roadmap-badges-left">
            <span className={`roadmap-status-badge ${item.isOngoing ? 'ongoing' : 'completed'}`}>
              {item.isOngoing ? (
                <>
                  <span className="status-pulse-dot" />
                  <span>Ongoing</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} />
                  <span>Completed</span>
                </>
              )}
            </span>
          </div>

          {item.duration && (
            <span className="meta-pill">
              <Calendar size={12} />
              <span>{item.duration}</span>
            </span>
          )}
        </div>

        <h3 className="roadmap-degree-title">
          <GraduationCap size={18} className="roadmap-title-icon" />
          <span>{item.degree}</span>
        </h3>

        {item.field_of_study && (
          <div className="roadmap-field">{item.field_of_study}</div>
        )}

        {item.institution && (
          <div className="roadmap-institution">
            <Building2 size={14} />
            <span>{item.institution}</span>
          </div>
        )}

        {item.description && (
          <p className="roadmap-description">{item.description}</p>
        )}

        {/* Skills Acquired Section */}
        {Array.isArray(item.skills) && item.skills.length > 0 && (
          <div className="roadmap-skills-block">
            <button
              type="button"
              className="roadmap-skills-toggle"
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand();
              }}
              aria-expanded={isExpanded}
            >
              <span className="roadmap-skills-heading">
                <Sparkles size={13} />
                <span>Skills &amp; Core Focus ({item.skills.length})</span>
              </span>
              {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            {isExpanded && (
              <>
                <ul className="roadmap-skills-list">
                  {(showAllSkills ? item.skills : item.skills.slice(0, 3)).map((skillLine, sIdx) => {
                    const { label, detail } = parseSkillEntry(skillLine);
                    return (
                      <li key={sIdx} className="roadmap-skill-row">
                        <span className="roadmap-skill-bullet" />
                        <span className="roadmap-skill-text">
                          {label ? (
                            <>
                              <strong className="roadmap-skill-group">{label}:</strong>{' '}
                              <span>{detail}</span>
                            </>
                          ) : (
                            detail
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {item.skills.length > 3 && (
                  <button
                    type="button"
                    className={`roadmap-show-more-btn ${showAllSkills ? 'is-open' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAllSkills((prev) => !prev);
                    }}
                  >
                    <span>
                      {showAllSkills
                        ? 'Show less'
                        : `Show +${item.skills.length - 3} more`}
                    </span>
                    {showAllSkills ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </article>
    </div>
  );
}

export default function EducationSection({ education }) {
  const { styleProps: headingStyleProps } = useInteractiveText();
  const [activeIndex, setActiveIndex] = useState(0);
  const [collapsedMap, setCollapsedMap] = useState({});

  useEffect(() => {
    const handleStepEvent = (e) => {
      if (e?.detail && typeof e.detail.index === 'number') {
        setActiveIndex(e.detail.index);
      }
    };
    window.addEventListener('portfolio:roadmap-step', handleStepEvent);
    return () => window.removeEventListener('portfolio:roadmap-step', handleStepEvent);
  }, []);

  if (!education || !Array.isArray(education) || education.length === 0) {
    return null;
  }

  const toggleExpand = (idx) => {
    setCollapsedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const progressPercent =
    education.length > 1 ? Math.round((activeIndex / (education.length - 1)) * 100) : 100;

  return (
    <SectionWrapper id="education">
      <div className="section-header">
        <h2 className="section-title" {...headingStyleProps}>
          Knowledge Path
        </h2>
      </div>

      {/* Connected Alternating Roadmap Track */}
      <div className="roadmap-container">
        <div className="roadmap-spine" aria-hidden="true">
          <div className="roadmap-spine-progress" style={{ height: `${progressPercent}%` }} />
        </div>

        {education.map((item, idx) => (
          <RoadmapMilestoneCard
            key={item.id || idx}
            item={item}
            index={idx}
            isActive={idx === activeIndex}
            isExpanded={!collapsedMap[idx]}
            onSelect={() => setActiveIndex(idx)}
            onToggleExpand={() => toggleExpand(idx)}
          />
        ))}
      </div>
    </SectionWrapper>
  );
}
