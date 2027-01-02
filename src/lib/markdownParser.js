/**
 * Human-friendly Markdown parser for content/*.md files.
 * Strips HTML comments, reads simple "Key: Value" fields and "## Section" blocks,
 * and normalizes items for all portfolio components.
 */

function cleanMarkdown(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
}

function splitHeadingSections(text, level = 2) {
  const lines = text.split('\n');
  const introLines = [];
  const sections = [];
  const headingPattern = new RegExp(`^#{${level}}\\s+(.+?)\\s*$`);
  let current = null;

  for (const line of lines) {
    const headingMatch = line.match(headingPattern);
    if (headingMatch) {
      if (current) {
        sections.push({
          heading: current.heading,
          body: current.lines.join('\n').trim()
        });
      }
      current = { heading: headingMatch[1].trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    } else {
      introLines.push(line);
    }
  }

  if (current) {
    sections.push({
      heading: current.heading,
      body: current.lines.join('\n').trim()
    });
  }

  return {
    intro: introLines.join('\n').trim(),
    sections
  };
}

function parseFieldsAndBody(text) {
  const fields = {};
  const bodyLines = [];
  const lines = text.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === '---' || line === '***') continue;

    // Match "Key: Value" where Key is words/spaces/underscores/hyphens (not URLs)
    const kvMatch = rawLine.match(/^\s*([A-Za-z][A-Za-z0-9 _-]{0,30}):\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1].trim().toLowerCase().replace(/[\s-]+/g, '_');
      const value = kvMatch[2].trim();
      fields[key] = value;
      continue;
    }

    bodyLines.push(rawLine);
  }

  const description = bodyLines.join('\n').trim();
  return { fields, description };
}

function extractSortYear(item) {
  if (!item) return 0;

  const allText = `${item.end_year || ''} ${item.start_year || ''} ${item.duration || ''} ${item.period || ''} ${item.years || ''} ${item.degree || ''} ${item.role || ''}`.toLowerCase();
  const isPresent =
    allText.includes('present') ||
    allText.includes('current') ||
    allText.includes('ongoing') ||
    allText.includes('now') ||
    allText.includes('enrolled');

  const years = allText.match(/\d{4}/g);
  const maxYear = years && years.length > 0 ? Math.max(...years.map(Number)) : 0;

  if (isPresent) {
    return maxYear > 0 ? maxYear + 10000 : 19999;
  }
  if (maxYear > 0) return maxYear;

  const numericId = Number(item.id);
  return !isNaN(numericId) && numericId > 0 ? numericId : 0;
}

function standardizeProjectType(val) {
  if (!val || typeof val !== 'string') return 'Personal Project';
  const trimmed = val.trim();
  if (!trimmed) return 'Personal Project';
  const lower = trimmed.toLowerCase();

  if (lower.includes('college') || lower.includes('academic') || lower.includes('university') || lower.includes('degree') || lower.includes('school')) {
    return 'College Project';
  }
  if (lower.includes('company') || lower.includes('work') || lower.includes('corporate') || lower.includes('industry') || lower.includes('client') || lower.includes('job') || lower.includes('professional')) {
    return 'Company Project';
  }
  if (lower.includes('research') || lower.includes('lab') || lower.includes('paper')) {
    return 'Research Project';
  }
  if (lower.includes('personal') || lower.includes('self')) {
    return 'Personal Project';
  }

  return trimmed.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());
}

function parseListValue(rawVal) {
  if (!rawVal) return [];
  return rawVal
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBooleanFlag(rawVal) {
  if (!rawVal) return false;
  const lower = String(rawVal).trim().toLowerCase();
  return lower === 'true' || lower === 'yes' || lower === '1';
}

export function parseProfileMarkdown(raw) {
  const cleaned = cleanMarkdown(raw);
  if (!cleaned) return null;

  const { intro, sections } = splitHeadingSections(cleaned);
  const { fields, description: introBody } = parseFieldsAndBody(intro);

  let bio = fields.bio || fields.summary || introBody || '';
  let about = fields.about || '';
  const stats = [];

  for (const section of sections) {
    const titleLower = section.heading.toLowerCase();
    if (titleLower === 'bio' || titleLower === 'summary') {
      if (section.body) bio = section.body;
    } else if (titleLower === 'about' || titleLower === 'story') {
      if (section.body) about = section.body;
    } else if (titleLower === 'stats') {
      for (const line of section.body.split('\n')) {
        const bullet = line.match(/^\s*[-*]\s+(.+)$/);
        if (!bullet) continue;
        const text = bullet[1].trim();
        if (text.includes('|')) {
          const [value, label] = text.split('|').map((s) => s.trim());
          if (value && label) stats.push({ value, label });
        } else if (text.includes(':')) {
          const [label, ...rest] = text.split(':');
          const value = rest.join(':').trim();
          if (value && label.trim()) stats.push({ value, label: label.trim() });
        }
      }
    }
  }

  return {
    name: fields.name || fields.full_name || fields.display_name || '',
    title: fields.title || fields.role || fields.headline || fields.job_title || '',
    bio,
    about,
    location: fields.location || fields.address || fields.city || '',
    email: fields.email || fields.contact_email || '',
    phone: fields.phone || fields.mobile || fields.phone_number || '',
    github: fields.github || fields.github_url || '',
    linkedin: fields.linkedin || fields.linkedin_url || '',
    kaggle: fields.kaggle || fields.kaggle_url || '',
    scholar: fields.scholar || fields.scholar_url || fields.google_scholar || '',
    twitter: fields.twitter || fields.twitter_url || fields.x || '',
    availability: fields.availability || 'Active for Opportunities',
    stats
  };
}

export function parseProjectsMarkdown(raw) {
  const cleaned = cleanMarkdown(raw);
  if (!cleaned) return [];

  const { sections } = splitHeadingSections(cleaned);
  const projects = sections.map((section, idx) => {
    const { fields, description } = parseFieldsAndBody(section.body);
    const rawType = fields.type || fields.project_type || fields.status || fields.context || '';
    const stdType = standardizeProjectType(rawType);
    const techStack = parseListValue(fields.tech || fields.tech_stack || fields.technologies || fields.tags);

    const rawOrder = fields.number || fields.order || fields.rank || fields.position || '';
    const parsedOrder = rawOrder !== '' ? Number(rawOrder) : NaN;
    const order = Number.isFinite(parsedOrder) && parsedOrder > 0 ? parsedOrder : Number.POSITIVE_INFINITY;

    const rawRepos = fields.repos || fields.repositories || fields.github_links || '';
    const repos = rawRepos
      ? rawRepos
          .split(',')
          .map((entry) => {
            const parts = entry.split('|').map((s) => s.trim());
            if (parts.length >= 2 && parts[1]) {
              return { label: parts[0], url: parts[1] };
            }
            const url = parts[0];
            return url ? { label: 'Source Code', url } : null;
          })
          .filter(Boolean)
      : [];

    const rawUse = fields.use || fields.app || fields.tool || fields.try || '';
    const rawDemo = rawUse || fields.demo || fields.link || fields.demo_url || fields.live_url || fields.url || '';
    let link = '';
    let linkLabel = rawUse ? 'Use Tool' : 'Live Demo';
    if (rawDemo) {
      const parts = rawDemo.split('|').map((s) => s.trim());
      if (parts.length >= 2 && parts[1]) {
        linkLabel = parts[0];
        link = parts[1];
      } else {
        link = parts[0];
      }
    }

    return {
      id: idx + 1,
      order,
      title: section.heading,
      description: fields.description || fields.summary || description || '',
      category: fields.category || fields.tag || 'Project',
      project_type: stdType,
      status: fields.status || stdType,
      start_year: fields.year || fields.start_year || '',
      tech_stack: techStack,
      github: fields.github || fields.github_url || fields.repo || fields.repo_url || '',
      repos,
      link,
      linkLabel,
      image_url: fields.image || fields.image_url || fields.cover || fields.cover_image || '',
      featured: parseBooleanFlag(fields.featured || fields.show_on_home)
    };
  });

  return projects.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    const yearA = extractSortYear(a);
    const yearB = extractSortYear(b);
    if (yearB !== yearA) return yearB - yearA;
    return a.id - b.id;
  });
}

export function parseSkillsMarkdown(raw) {
  const cleaned = cleanMarkdown(raw);
  if (!cleaned) return [];

  const { intro, sections } = splitHeadingSections(cleaned);
  const skills = [];
  let nextId = 1;

  const addBulletsFromBlock = (block, category) => {
    for (const line of block.split('\n')) {
      const match = line.match(/^\s*[-*]\s+(.+?)\s*$/);
      if (!match) continue;
      const rawItem = match[1].trim();
      if (!rawItem) continue;

      const [namePart, profPart] = rawItem.split('|').map((s) => s.trim());
      if (!namePart) continue;
      const parsedProf = Number(profPart);

      skills.push({
        id: nextId++,
        name: namePart,
        category: category || 'General',
        proficiency: !isNaN(parsedProf) && parsedProf > 0 ? parsedProf : 90
      });
    }
  };

  if (intro) addBulletsFromBlock(intro, 'General');
  for (const section of sections) {
    addBulletsFromBlock(section.body, section.heading);
  }

  return skills;
}

function extractStartYear(item) {
  if (!item) return Number.MAX_SAFE_INTEGER;

  const explicit = `${item.start_year || ''}`.match(/\d{4}/);
  if (explicit) return Number(explicit[0]);

  const fallbackYears = `${item.duration || ''} ${item.period || ''} ${item.years || ''}`.match(/\d{4}/g);
  if (fallbackYears && fallbackYears.length > 0) {
    return Math.min(...fallbackYears.map(Number));
  }

  return Number.MAX_SAFE_INTEGER;
}

function formatExperienceDuration(startYear, duration) {
  const cleanYear = (startYear || '').trim();
  const cleanDuration = (duration || '').trim();
  if (!cleanYear) return cleanDuration;
  if (!cleanDuration) return cleanYear;
  if (cleanDuration.includes(cleanYear)) return cleanDuration;
  return `${cleanYear} · ${cleanDuration}`;
}

export function parseExperienceMarkdown(raw) {
  const cleaned = cleanMarkdown(raw);
  if (!cleaned) return [];

  const { sections } = splitHeadingSections(cleaned, 2);
  const parsedItems = [];

  for (let idx = 0; idx < sections.length; idx++) {
    const section = sections[idx];
    const { intro: companyHeaderBlock, sections: subRoles } = splitHeadingSections(section.body, 3);

    if (subRoles.length > 0) {
      const { fields: compFields } = parseFieldsAndBody(companyHeaderBlock);
      const roles = subRoles.map((sub, rIdx) => {
        const { fields: roleFields, description } = parseFieldsAndBody(sub.body);
        const startYear = roleFields.year || roleFields.start || roleFields.start_year || '';
        const rawDuration = roleFields.duration || roleFields.period || roleFields.years || '';
        return {
          id: `${idx + 1}-${rIdx + 1}`,
          orderIndex: rIdx,
          role: sub.heading,
          start_year: startYear,
          duration: formatExperienceDuration(startYear, rawDuration),
          location: roleFields.location || roleFields.place || '',
          description: roleFields.description || roleFields.details || description || ''
        };
      });

      const compStart = compFields.year || compFields.start || compFields.start_year || '';
      const compDuration = compFields.duration || compFields.period || compFields.years || '';

      parsedItems.push({
        id: idx + 1,
        isProgression: roles.length > 1,
        role: roles[0]?.role || '',
        company: compFields.company || compFields.organization || section.heading,
        start_year: compStart || roles[0]?.start_year || '',
        duration: formatExperienceDuration(compStart, compDuration),
        location: compFields.location || compFields.place || roles.find((r) => r.location)?.location || '',
        description: roles[0]?.description || '',
        roles
      });
    } else {
      const { fields, description } = parseFieldsAndBody(section.body);
      const startYear = fields.year || fields.start || fields.start_year || '';
      const rawDuration = fields.duration || fields.period || fields.years || '';
      parsedItems.push({
        id: idx + 1,
        isProgression: false,
        role: section.heading,
        company: fields.company || fields.organization || fields.employer || '',
        start_year: startYear,
        duration: formatExperienceDuration(startYear, rawDuration),
        location: fields.location || fields.place || '',
        description: fields.description || fields.details || description || '',
        roles: []
      });
    }
  }

  // Merge entries sharing the same company name into a single promotion timeline card
  const grouped = [];
  const companyMap = new Map();

  for (const item of parsedItems) {
    const companyKey = (item.company || '').trim().toLowerCase();
    if (!companyKey) {
      grouped.push(item);
      continue;
    }

    const existing = companyMap.get(companyKey);
    if (existing) {
      if (existing.roles.length === 0) {
        existing.roles.push({
          id: `${existing.id}-0`,
          orderIndex: 0,
          role: existing.role,
          start_year: existing.start_year,
          duration: existing.duration,
          location: existing.location,
          description: existing.description
        });
      }
      if (item.roles.length > 0) {
        existing.roles.push(...item.roles);
      } else {
        existing.roles.push({
          id: `${item.id}`,
          orderIndex: existing.roles.length,
          role: item.role,
          start_year: item.start_year,
          duration: item.duration,
          location: item.location,
          description: item.description
        });
      }
      existing.isProgression = existing.roles.length > 1;
      if (!existing.location && item.location) existing.location = item.location;
    } else {
      companyMap.set(companyKey, item);
      grouped.push(item);
    }
  }

  // Sort roles inside each company chronologically: oldest at top -> newest/upgraded down below
  for (const item of grouped) {
    if (item.roles.length > 1) {
      item.roles.sort((a, b) => {
        const ya = extractStartYear(a);
        const yb = extractStartYear(b);
        if (ya !== yb) return ya - yb;
        return (a.orderIndex ?? 0) - (b.orderIndex ?? 0);
      });
      const earliestYear = item.roles.map(extractStartYear).find((y) => y < Number.MAX_SAFE_INTEGER);
      if (earliestYear !== undefined && !item.start_year) {
        item.start_year = String(earliestYear);
      }
    }
  }

  // Sort experience companies chronologically: oldest first at top -> newest down below
  return grouped.sort((a, b) => {
    const yearA = extractStartYear(a);
    const yearB = extractStartYear(b);
    if (yearA !== yearB) return yearA - yearB;
    return a.id - b.id;
  });
}

export function parseEducationMarkdown(raw) {
  const cleaned = cleanMarkdown(raw);
  if (!cleaned) return [];

  const { sections } = splitHeadingSections(cleaned);

  return sections.map((section, idx) => {
    const lines = section.body.split('\n');
    const fields = {};
    const skills = [];
    const descriptionLines = [];
    let inSkillsBlock = false;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed === '---' || trimmed === '***') continue;

      // Detect "Skills:" or "### Skills" header inside an education milestone
      if (/^(?:#{1,4}\s*)?skills\s*:?\s*$/i.test(trimmed)) {
        inSkillsBlock = true;
        continue;
      }

      // Parse bullet items into skills list
      const bulletMatch = rawLine.match(/^\s*[-*]\s+(.+?)\s*$/);
      if (bulletMatch) {
        skills.push(bulletMatch[1].trim());
        continue;
      }

      // Parse Key: Value fields when not inside a skills bullet block
      if (!inSkillsBlock) {
        const kvMatch = rawLine.match(/^\s*([A-Za-z][A-Za-z0-9 _-]{0,30}):\s*(.*)$/);
        if (kvMatch) {
          const key = kvMatch[1].trim().toLowerCase().replace(/[\s-]+/g, '_');
          const value = kvMatch[2].trim();
          fields[key] = value;
          continue;
        }
      }

      descriptionLines.push(trimmed);
    }

    // Also support inline comma-separated "Skills: A, B" if provided as a single line
    if (fields.skills && skills.length === 0) {
      skills.push(...parseListValue(fields.skills));
    }

    const duration =
      fields.period ||
      fields.duration ||
      fields.years ||
      fields.passed_out ||
      (fields.start_year && fields.end_year ? `${fields.start_year} - ${fields.end_year}` : fields.start_year || fields.end_year || '');

    const rawStatus = (fields.status || '').toLowerCase();
    const isOngoing =
      rawStatus.includes('ongoing') ||
      rawStatus.includes('present') ||
      rawStatus.includes('current') ||
      duration.toLowerCase().includes('ongoing') ||
      duration.toLowerCase().includes('present');

    return {
      id: idx + 1,
      stepNumber: String(idx + 1).padStart(2, '0'),
      degree: section.heading,
      field_of_study: fields.field || fields.field_of_study || fields.major || '',
      institution: fields.institution || fields.school || fields.university || fields.college || '',
      start_year: fields.start_year || fields.start || fields.start_date || '',
      end_year: fields.end_year || fields.end || fields.end_date || fields.passed_out || '',
      duration,
      status: isOngoing ? 'Ongoing' : 'Completed',
      isOngoing,
      skills,
      description: fields.description || fields.details || descriptionLines.join(' ').trim()
    };
  });
}
