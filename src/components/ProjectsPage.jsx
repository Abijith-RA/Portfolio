import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { FolderGit2 } from 'lucide-react';
import ProjectCard from './ProjectCard';

function normalizeCategory(raw = '') {
  if (!raw || typeof raw !== 'string') return 'Project';
  const base = raw.split('·')[0].trim();
  return base || 'Project';
}

function wrapSignedOffset(diff, total) {
  let d = ((diff % total) + total) % total;
  if (d > total / 2) d -= total;
  return d;
}

export default function ProjectsPage({ projects = [] }) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const stageRef = useRef(null);
  const progressFillRef = useRef(null);
  const cardSlotRefs = useRef([]);
  const posRef = useRef(0);
  const targetPosRef = useRef(null);
  const speedRef = useRef(0.24);
  const dirRef = useRef(1);
  const hoveredRef = useRef(false);
  const dragRef = useRef({ active: false, startX: 0, startPos: 0, moved: false });
  const activeIndexRef = useRef(0);

  const allProjects = useMemo(() => {
    return Array.isArray(projects) ? projects : [];
  }, [projects]);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const project of allProjects) {
      const cat = normalizeCategory(project.category);
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return [
      { label: 'All', count: allProjects.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({ label, count }))
    ];
  }, [allProjects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'All') return allProjects;
    return allProjects.filter((p) => normalizeCategory(p.category) === selectedCategory);
  }, [allProjects, selectedCategory]);

  const isOrbitView = selectedCategory === 'All';

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    posRef.current = 0;
    targetPosRef.current = null;
    dirRef.current = 1;
    activeIndexRef.current = 0;
    hoveredRef.current = false;
  };

  const focusCardIndex = useCallback((index, total) => {
    if (total <= 1) {
      targetPosRef.current = 0;
      return;
    }
    if (total === 2) {
      targetPosRef.current = index;
      return;
    }
    const delta = wrapSignedOffset(index - posRef.current, total);
    targetPosRef.current = posRef.current + delta;
  }, []);

  useEffect(() => {
    if (!isOrbitView) return undefined;
    const count = allProjects.length;
    if (count === 0) return undefined;

    let rafId = 0;
    let lastTime = performance.now();

    const applyCoverflowTransforms = () => {
      const stageEl = stageRef.current;
      const stageWidth = stageEl ? stageEl.clientWidth : 1280;
      const isCompact = stageWidth <= 760;
      const isWide = stageWidth >= 1320;
      const spacing = isCompact
        ? Math.min(315, stageWidth * 0.84)
        : Math.min(455, Math.max(395, stageWidth * 0.255));
      const maxVisible =
        count === 3
          ? 1.44
          : count === 4
            ? 1.88
            : count >= 6 && isWide
              ? 2.65
              : 1.95;

      let bestFrontIdx = 0;
      let bestAbsRel = Infinity;

      for (let i = 0; i < count; i++) {
        const el = cardSlotRefs.current[i];
        if (!el) continue;

        if (count === 1) {
          el.style.transform = 'translate(-50%, -50%) translate3d(0px, 0px, 0px) rotateY(0deg) scale(1)';
          el.style.opacity = '1';
          el.style.zIndex = '50';
          el.style.pointerEvents = 'auto';
          el.style.visibility = 'visible';
          bestFrontIdx = 0;
          continue;
        }

        const rel = count === 2 ? i - posRef.current : wrapSignedOffset(i - posRef.current, count);
        const absRel = Math.abs(rel);

        if (absRel < bestAbsRel) {
          bestAbsRel = absRel;
          bestFrontIdx = i;
        }

        if (count > 2 && absRel >= maxVisible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          el.style.visibility = 'hidden';
          el.style.zIndex = '0';
          continue;
        }

        const t = Math.min(1, absRel / maxVisible);
        const compressedDist = absRel > 0 ? Math.pow(absRel, 0.94) : 0;
        const x = Math.sign(rel) * compressedDist * spacing;
        const z = -Math.pow(absRel, 1.1) * (isCompact ? 80 : 105);
        const scale = Math.max(0.72, 1 - absRel * 0.12);
        const rotY = Math.max(-22, Math.min(22, -rel * (isCompact ? 10 : 13)));
        const opacity = count === 2 ? Math.max(0.55, 1 - absRel * 0.38) : Math.pow(1 - t, 0.85);

        el.style.visibility = 'visible';
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round((3 - Math.min(3, absRel)) * 30));
        el.style.pointerEvents = opacity > 0.16 ? 'auto' : 'none';
      }

      activeIndexRef.current = bestFrontIdx;

      if (progressFillRef.current && count > 1) {
        const pct = ((bestFrontIdx + 1) / count) * 100;
        progressFillRef.current.style.width = `${pct.toFixed(1)}%`;
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (count <= 1) {
        posRef.current = 0;
        targetPosRef.current = null;
      } else if (dragRef.current.active) {
        // Driven directly by pointer drag
      } else if (targetPosRef.current !== null) {
        const diff = targetPosRef.current - posRef.current;
        posRef.current += diff * Math.min(1, dt * 7.5);
        if (Math.abs(diff) < 0.004) {
          posRef.current = targetPosRef.current;
          targetPosRef.current = null;
        }
      } else {
        const shouldMove = !hoveredRef.current;
        const baseVel = count === 2 ? 0.18 * dirRef.current : 0.22;
        const targetVel = shouldMove ? baseVel : 0;
        speedRef.current += (targetVel - speedRef.current) * Math.min(1, dt * 7);
        posRef.current += speedRef.current * dt;

        if (count === 2) {
          if (posRef.current >= 1) {
            posRef.current = 1;
            dirRef.current = -1;
          } else if (posRef.current <= 0) {
            posRef.current = 0;
            dirRef.current = 1;
          }
        }
      }

      applyCoverflowTransforms();
      rafId = requestAnimationFrame(tick);
    };

    applyCoverflowTransforms();
    rafId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(rafId);
  }, [allProjects, isOrbitView]);

  const handlePointerDown = (e) => {
    if (!isOrbitView || allProjects.length <= 1) return;
    if (e.target.closest('a, button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startPos: posRef.current,
      moved: false
    };
    targetPosRef.current = null;
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 4) {
      dragRef.current.moved = true;
    }
    const nextPos = dragRef.current.startPos - dx / 320;
    posRef.current = allProjects.length === 2 ? Math.max(0, Math.min(1, nextPos)) : nextPos;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="projects-page-wrapper">
      <div className="projects-page-grid-bg" aria-hidden="true" />

      {/* Centered Obsidian Category Filter Bar */}
      {categories.length > 2 && (
        <header className="projects-orbit-header">
          <div className="projects-capsule-bar" role="tablist" aria-label="Filter projects by category">
            {categories.map(({ label, count }) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={selectedCategory === label}
                className={`projects-capsule-btn ${selectedCategory === label ? 'is-active' : ''}`}
                onClick={() => handleSelectCategory(label)}
              >
                <span>{label}</span>
                <span className="projects-capsule-count">{count}</span>
              </button>
            ))}
          </div>
        </header>
      )}

      {/* Interactive 3D Coverflow when "All" is active; full 3-column grid when filtered */}
      <main className="projects-page-content">
        {filteredProjects.length === 0 ? (
          <div className="skills-empty-state">
            <FolderGit2 size={44} className="empty-icon" />
            <h3>No projects found</h3>
            <p>Select another category above to view projects.</p>
          </div>
        ) : isOrbitView ? (
          <div className="projects-orbit-showcase">
            <div
              ref={stageRef}
              className={`projects-orbit-stage ${allProjects.length === 1 ? 'is-single-item' : ''}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <div className="projects-orbit-ring" aria-hidden="true" />
              <div className="projects-orbit-floor-glow" aria-hidden="true" />

              {allProjects.map((project, idx) => (
                <div
                  key={`orbit-${project.id || project.title}`}
                  ref={(el) => {
                    cardSlotRefs.current[idx] = el;
                  }}
                  className="orbit-card-slot"
                  onMouseEnter={() => {
                    hoveredRef.current = true;
                  }}
                  onMouseLeave={() => {
                    hoveredRef.current = false;
                  }}
                  onClick={(e) => {
                    if (dragRef.current.moved) return;
                    if (e.target.closest('a, button')) return;
                    if (idx !== activeIndexRef.current) {
                      focusCardIndex(idx, allProjects.length);
                    }
                  }}
                >
                  <ProjectCard project={project} index={idx} disableReveal />
                </div>
              ))}
            </div>

            {allProjects.length > 1 && (
              <div className="projects-orbit-rail" aria-hidden="true">
                <div ref={progressFillRef} className="projects-orbit-rail-fill" />
              </div>
            )}
          </div>
        ) : (
          <div key={selectedCategory} className="projects-filtered-stage">
            <div
              className={`projects-auto-grid projects-filtered-grid ${
                filteredProjects.length === 1 ? 'is-single' : ''
              }`}
            >
              {filteredProjects.map((project, idx) => (
                <ProjectCard key={project.id || project.title} project={project} index={idx} disableReveal />
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
