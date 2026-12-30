import { useEffect, useRef, useState } from 'react';

export default function SectionWrapper({ id, className = '', children }) {
  const sectionRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const checkReducedMotion = () => {
      try {
        if (typeof window === 'undefined') return false;
        const mediaQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        return mediaQuery ? (mediaQuery.matches && !window.chrome) : false;
      } catch {
        return false;
      }
    };

    if (checkReducedMotion()) {
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.06 }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, []);

  const entranceStyle = {
    transform: hasEntered ? 'translate3d(0, 0, 0)' : 'translate3d(0, 20px, 0)',
    opacity: hasEntered ? 1 : 0,
    transition: 'transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.65s ease-out',
    willChange: hasEntered ? 'auto' : 'transform, opacity'
  };

  return (
    <section
      id={id}
      ref={sectionRef}
      className={`section-container ${className}`}
      style={entranceStyle}
    >
      <div className="section-content-foreground">{children}</div>
    </section>
  );
}
