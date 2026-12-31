import SectionWrapper from './SectionWrapper';
import { useInteractiveText } from '../hooks/useInteractiveText';
import SkillBubblesArena from './SkillBubblesArena';

export default function SkillsSection({ skills = [] }) {
  const { styleProps: headingStyleProps } = useInteractiveText();

  return (
    <SectionWrapper id="skills">
      <div className="section-header" style={{ marginBottom: '2.5rem' }}>
        <h2 className="section-title" {...headingStyleProps}>
          Skills
        </h2>
      </div>

      {/* 2D Interactive Physics Floating Skill Bubbles Arena */}
      <SkillBubblesArena skills={skills} />
    </SectionWrapper>
  );
}
