import { Briefcase, Calendar, MapPin } from 'lucide-react';
import SectionWrapper from './SectionWrapper';
import { useScrollReveal } from '../hooks/useScrollReveal';

function TimelineCard({ item, index = 0 }) {
  const reveal = useScrollReveal({
    direction: 'up',
    delay: (index % 3) * 90,
    duration: 500
  });

  const hasProgression = item.isProgression && Array.isArray(item.roles) && item.roles.length > 1;

  return (
    <div ref={reveal.ref} style={reveal.style} className="timeline-card">
      {hasProgression ? (
        <>
          <div className="timeline-card-header">
            <div>
              <h3 className="timeline-role">{item.company}</h3>
            </div>

            <div className="timeline-meta">
              {item.duration && (
                <span className="meta-pill">
                  <Calendar size={13} />
                  <span>{item.duration}</span>
                </span>
              )}
              {item.location && (
                <span className="meta-pill">
                  <MapPin size={13} />
                  <span>{item.location}</span>
                </span>
              )}
            </div>
          </div>

          <div className="timeline-roles-stack">
            {item.roles.map((r, rIdx) => (
              <div
                key={r.id || rIdx}
                className={`timeline-subrole ${rIdx === item.roles.length - 1 ? 'is-latest' : ''}`}
              >
                <span className="timeline-subrole-dot" aria-hidden="true" />
                <div className="timeline-subrole-body">
                  <div className="timeline-subrole-head">
                    <h4 className="timeline-subrole-title">{r.role}</h4>
                    {r.duration && (
                      <span className="meta-pill">
                        <Calendar size={12} />
                        <span>{r.duration}</span>
                      </span>
                    )}
                  </div>
                  {r.description && <p className="timeline-description">{r.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="timeline-card-header">
            <div>
              <h3 className="timeline-role">{item.role}</h3>
              {item.company && <h4 className="timeline-company">{item.company}</h4>}
            </div>

            <div className="timeline-meta">
              {item.duration && (
                <span className="meta-pill">
                  <Calendar size={13} />
                  <span>{item.duration}</span>
                </span>
              )}
              {item.location && (
                <span className="meta-pill">
                  <MapPin size={13} />
                  <span>{item.location}</span>
                </span>
              )}
            </div>
          </div>

          {item.description && <p className="timeline-description">{item.description}</p>}
        </>
      )}
    </div>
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

      <div className="timeline-wrapper">
        <div className="timeline-line" />

        {experience.map((item, idx) => (
          <div key={item.id || idx} className="timeline-item">
            <div className="timeline-node">
              <Briefcase size={16} />
            </div>

            <TimelineCard item={item} index={idx} />
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}
