import { MapPin, Calendar, ArrowUpRight } from 'lucide-react';
import SectionWrapper from './SectionWrapper';
import { useScrollReveal } from '../hooks/useScrollReveal';

function getDisplayYearLabel(item) {
  if (item.isProgression && Array.isArray(item.roles) && item.roles.length > 1) {
    const years = item.roles
      .map((r) => String(r.start_year || '').trim())
      .filter(Boolean);
    if (years.length > 1 && years[0] !== years[years.length - 1]) {
      return `${years[0]} – ${years[years.length - 1]}`;
    }
    if (years.length > 0) return years[0];
  }
  return item.start_year || '';
}

function EditorialExperienceRow({ item, index = 0 }) {
  const reveal = useScrollReveal({
    direction: 'up',
    delay: (index % 3) * 80,
    duration: 500
  });

  const hasProgression = item.isProgression && Array.isArray(item.roles) && item.roles.length > 1;
  const yearLabel = getDisplayYearLabel(item);

  return (
    <article ref={reveal.ref} style={reveal.style} className="exp-ledger-card">
      {/* Left Architectural Company Pane */}
      <div className="exp-ledger-side">
        {yearLabel && (
          <span className="exp-year-pill">
            <span className="exp-year-dot" aria-hidden="true" />
            <span>{yearLabel}</span>
          </span>
        )}
        {item.company && <h3 className="exp-company">{item.company}</h3>}
        {item.location && (
          <div className="exp-location">
            <MapPin size={12} />
            <span>{item.location}</span>
          </div>
        )}
      </div>

      {/* Right Roles & Summary Pane */}
      <div className="exp-ledger-main">
        {hasProgression ? (
          item.roles.map((r, rIdx) => {
            const isLatest = rIdx === item.roles.length - 1;
            return (
              <div
                key={r.id || rIdx}
                className={`exp-role-step ${isLatest ? 'is-latest' : ''}`}
              >
                <div className="exp-role-header">
                  <h4 className="exp-role-title">
                    {rIdx > 0 && <ArrowUpRight size={15} className="exp-upgrade-icon" aria-hidden="true" />}
                    <span>{r.role}</span>
                  </h4>
                  {r.duration && (
                    <span className="meta-pill">
                      <Calendar size={12} />
                      <span>{r.duration}</span>
                    </span>
                  )}
                </div>
                {r.description && <p className="exp-description">{r.description}</p>}
              </div>
            );
          })
        ) : (
          <div className="exp-role-step is-latest">
            <div className="exp-role-header">
              <h4 className="exp-role-title">{item.role}</h4>
              {item.duration && (
                <span className="meta-pill">
                  <Calendar size={12} />
                  <span>{item.duration}</span>
                </span>
              )}
            </div>
            {item.description && <p className="exp-description">{item.description}</p>}
          </div>
        )}
      </div>
    </article>
  );
}

export default function ExperienceTimeline({ experience }) {
  if (!experience || !Array.isArray(experience) || experience.length === 0) {
    return null;
  }

  return (
    <SectionWrapper id="experience">
      <div className="section-header">
        <h2 className="section-title">Experience</h2>
      </div>

      <div className="exp-ledger-list">
        {experience.map((item, idx) => (
          <EditorialExperienceRow key={item.id || idx} item={item} index={idx} />
        ))}
      </div>
    </SectionWrapper>
  );
}
