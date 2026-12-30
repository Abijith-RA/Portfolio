import SectionWrapper from './SectionWrapper';
import { ArrowRight } from 'lucide-react';
import { useInteractiveText } from '../hooks/useInteractiveText';
import SkillBubblesArena from './SkillBubblesArena';

export default function SkillsSection({ skills = [], onNavigateSkills }) {
  const { styleProps: headingStyleProps } = useInteractiveText();

  return (
    <SectionWrapper id="skills">
      <div className="section-header" style={{ marginBottom: '2.5rem' }}>
        <h2 className="section-title" {...headingStyleProps}>
          Skills
        </h2>
        <p className="section-description">
          Core programming languages, data science frameworks, and development toolkits.
        </p>
      </div>

      {/* 2D Interactive Physics Floating Skill Bubbles Arena */}
      <SkillBubblesArena skills={skills} />

      {onNavigateSkills && (
        <div className="section-cta-row">
          <button
            type="button"
            className="btn-secondary-glass"
            onClick={onNavigateSkills}
          >
            <span>Explore Full Skill Stack</span>
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </SectionWrapper>
  );
}
