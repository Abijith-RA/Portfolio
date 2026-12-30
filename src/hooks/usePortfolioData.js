import { useMemo } from 'react';
import profileMd from '../../content/profile.md?raw';
import projectsMd from '../../content/projects.md?raw';
import skillsMd from '../../content/skills.md?raw';
import experienceMd from '../../content/experience.md?raw';
import educationMd from '../../content/education.md?raw';
import {
  parseProfileMarkdown,
  parseProjectsMarkdown,
  parseSkillsMarkdown,
  parseExperienceMarkdown,
  parseEducationMarkdown
} from '../lib/markdownParser';

/**
 * Loads portfolio content directly from the editable Markdown files in content/*.md.
 * Zero network latency and instant Vite HMR updates when editing any .md file.
 */
export function usePortfolioData() {
  return useMemo(() => {
    const profile = parseProfileMarkdown(profileMd);
    const projects = parseProjectsMarkdown(projectsMd);
    const skills = parseSkillsMarkdown(skillsMd);
    const experience = parseExperienceMarkdown(experienceMd);
    const education = parseEducationMarkdown(educationMd);

    return {
      profile,
      projects,
      skills,
      experience,
      education
    };
  }, []);
}
