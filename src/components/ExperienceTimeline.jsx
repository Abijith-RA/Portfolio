import { useState, useEffect } from 'react';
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

function WorkstationIllustration({ isSeated }) {
  return (
    <div className={`exp-workstation-stage ${isSeated ? 'is-seated' : ''}`} aria-hidden="true">
      {/* Anchor coordinate where the 3D companion lands & sits */}
      <span className="exp-seat-anchor" />

      <svg
        viewBox="0 0 200 104"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="exp-workstation-svg"
      >
        {/* Subtle floor shadow baseline */}
        <line x1="18" y1="96" x2="188" y2="96" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

        {/* Empty Studio Chair (Left) */}
        <g className="exp-chair">
          {/* Wheel base & stem */}
          <path d="M58 75 L58 91" stroke="#3f3f46" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 94 L58 90 L76 94" stroke="#52525b" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="95" r="2.2" fill="#71717a" />
          <circle cx="76" cy="95" r="2.2" fill="#71717a" />
          {/* Curved backrest */}
          <path
            d="M32 30 C29 44, 30 58, 36 69"
            stroke="#52525b"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M32 30 C29 44, 30 58, 36 69"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Seat cushion */}
          <rect
            x="33"
            y="68"
            width="50"
            height="7"
            rx="3.5"
            fill="#18181b"
            stroke={isSeated ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.16)'}
            strokeWidth="1"
          />
        </g>

        {/* Minimalist Desk & Laptop (Right) */}
        <g className="exp-desk">
          {/* Desk legs */}
          <line x1="104" y1="67" x2="104" y2="96" stroke="#27272a" strokeWidth="2.5" />
          <line x1="178" y1="67" x2="178" y2="96" stroke="#27272a" strokeWidth="2.5" />
          {/* Desk top */}
          <rect
            x="96"
            y="64"
            width="90"
            height="4"
            rx="2"
            fill="#18181b"
            stroke="rgba(255,255,255,0.15)"
            strokeWidth="1"
          />

          {/* Laptop keyboard base */}
          <rect
            x="110"
            y="61"
            width="36"
            height="3"
            rx="1.5"
            fill="#27272a"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.8"
          />

          {/* Screen ambient glow when seated */}
          {isSeated && (
            <polygon
              points="146,61 161,27 104,42 108,61"
              fill="url(#laptopGlow)"
              opacity="0.32"
            />
          )}

          {/* Tilted Laptop Lid */}
          <path
            d="M144 61 L160 27"
            stroke={isSeated ? '#f4f4f5' : '#52525b'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Inner active screen highlight */}
          <path
            d="M143.5 59 L158.2 28.5"
            stroke={isSeated ? '#ffffff' : '#27272a'}
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Tiny floating code prompt indicator above keyboard when active */}
          {isSeated && (
            <g className="exp-code-pulse">
              <line x1="130" y1="39" x2="145" y2="39" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="126" y1="44" x2="141" y2="44" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}
        </g>

        <defs>
          <linearGradient id="laptopGlow" x1="154" y1="44" x2="105" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

function EditorialExperienceRow({ item, index = 0, isSeated = false }) {
  const reveal = useScrollReveal({
    direction: 'up',
    delay: (index % 3) * 80,
    duration: 500
  });

  const hasProgression = item.isProgression && Array.isArray(item.roles) && item.roles.length > 1;
  const yearLabel = getDisplayYearLabel(item);

  return (
    <article ref={reveal.ref} style={reveal.style} className="exp-ledger-card">
      {/* Left Architectural Company Pane + Empty Workstation Seat */}
      <div className="exp-ledger-side">
        <div className="exp-ledger-side-info">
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

        <WorkstationIllustration isSeated={isSeated} />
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
  const [seatedIndex, setSeatedIndex] = useState(-1);

  useEffect(() => {
    const handleSeatEvent = (e) => {
      if (e?.detail && typeof e.detail.index === 'number') {
        setSeatedIndex(e.detail.index);
      }
    };
    window.addEventListener('portfolio:experience-seat', handleSeatEvent);
    return () => window.removeEventListener('portfolio:experience-seat', handleSeatEvent);
  }, []);

  if (!experience || !Array.isArray(experience) || experience.length === 0) {
    return null;
  }

  return (
    <SectionWrapper id="experience">
      <div className="section-header">
        <h2 className="section-title">Training</h2>
      </div>

      <div className="exp-ledger-list">
        {experience.map((item, idx) => (
          <EditorialExperienceRow
            key={item.id || idx}
            item={item}
            index={idx}
            isSeated={idx === seatedIndex}
          />
        ))}
      </div>
    </SectionWrapper>
  );
}
