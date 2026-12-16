#!/usr/bin/env node

/**
 * Dual-Theme README.md Generator
 * Dynamically renders README.md from config/profile.config.mjs and
 * data/profile-data.json:
 *   - GitHub-native <picture> blocks for all 5 full-width cards
 *   - Clickable 2x2 featured-projects grid (each card links to its repo)
 *   - Social strip with only valid, non-placeholder URLs
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { profile, socials } from '../config/profile.config.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');
const README_PATH = join(PROJECT_ROOT, 'README.md');

const FULL_WIDTH_CARDS = [
  ['hero', 'Hero'],
  ['timeline', 'Git Timeline'],
  ['telemetry', 'System Telemetry'],
  ['stack', 'Core Engineering Stack'],
  ['activity', '52-Week Contribution Wave']
];

function loadData() {
  if (existsSync(DATA_FILE)) {
    try {
      return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
      console.error('Warning: could not parse profile-data.json');
    }
  }
  return {};
}

/** A social URL is valid only when it is a real http(s) URL, not "#". */
function isValidUrl(url) {
  return typeof url === 'string' && /^https?:\/\/\S+$/.test(url.trim()) && url.trim() !== '#';
}

function pictureBlock(card, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/${card}.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/${card}.svg" />
  <img alt="${alt}" src="./dist/dark/${card}.svg" width="${width}" />
</picture>`;
}

function buildProjectsGrid(projects) {
  const username = profile?.username || 'shadullahpfp';
  const cell = (repo, i) => {
    // Cards must open the project's exact GitHub repo; normalize any
    // non-GitHub (product/site) URL to the canonical repo location.
    const url = isValidUrl(repo.url) && repo.url.includes('github.com')
      ? repo.url
      : `https://github.com/${username}/${repo.title}`;
    const label = repo.title;
    return `<td align="center">
      <a href="${url}">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/project-${i + 1}.svg" />
          <source media="(prefers-color-scheme: light)" srcset="./dist/light/project-${i + 1}.svg" />
          <img alt="${label}" src="./dist/dark/project-${i + 1}.svg" width="412" />
        </picture>
      </a>
    </td>`;
  };

  return `<table align="center" border="0" cellpadding="0" cellspacing="0" style="max-width: 840px;">
  <tr>
    ${cell(projects[0] || { title: 'Project', url: '' }, 0)}
    ${cell(projects[1] || { title: 'Project', url: '' }, 1)}
  </tr>
  <tr>
    ${cell(projects[2] || { title: 'Project', url: '' }, 2)}
    ${cell(projects[3] || { title: 'Project', url: '' }, 3)}
  </tr>
</table>`;
}

function buildSocialStrip() {
  const entries = [];
  if (isValidUrl(socials?.github)) {
    entries.push(`[GitHub](${socials.github})`);
  } else if (profile?.username) {
    entries.push(`[GitHub](https://github.com/${profile.username})`);
  }
  if (isValidUrl(socials?.leetcode)) entries.push(`[LeetCode](${socials.leetcode})`);
  if (isValidUrl(socials?.portfolio)) entries.push(`[Portfolio](${socials.portfolio})`);
  if (isValidUrl(socials?.linkedin)) entries.push(`[LinkedIn](${socials.linkedin})`);
  if (isValidUrl(socials?.x)) entries.push(`[X](${socials.x})`);

  if (entries.length === 0) return '';
  return `## Connect

${entries.join(' &nbsp;•&nbsp; ')}
`;
}

function generateReadme(data, projects) {
  const displayName = profile?.displayName || data?.profile?.name || 'Mohammad Shadullah';
  const role = profile?.role || data?.profile?.bio || 'Full-Stack, AI & Cyber Security Engineer';
  const location = profile?.location || '';
  const username = profile?.username || data?.profile?.login || 'shadullahpfp';

  const heroBlock = pictureBlock('hero', 'Hero', 840);
  const cards = FULL_WIDTH_CARDS.slice(1)
    .map(([card, alt]) => pictureBlock(card, alt, 840))
    .join('\n\n');

  const locationLine = location ? ` &nbsp;•&nbsp; ${location}` : '';

  return `<div align="center">

# ${displayName}

\`${role}\`${locationLine}

**Full-Stack & AI-Native Systems Engineer** — shipping production web apps,
AI automation pipelines, and security-hardened tooling. Building fast,
resilient software at the intersection of product and infrastructure.

[![Profile](https://img.shields.io/badge/focus-full--stack_%2B_AI_%2B_security-39d353?style=flat-square)](https://github.com/${username})

</div>

${heroBlock}

${cards}

## Featured Projects

Click any card to open the repository:

${buildProjectsGrid(projects)}

---

<div align="center">

![Status](https://img.shields.io/badge/status-active_building-39d353?style=flat-square)
![Platform](https://img.shields.io/badge/runtime-node_18_%2B-24292f?style=flat-square)

</div>

${buildSocialStrip}`;
}

async function main() {
  const data = loadData();
  const projects = (Array.isArray(data?.featuredRepos) ? data.featuredRepos : [])
    .filter((r) => r && typeof r.title === 'string')
    .map((r) => ({
      title: r.title,
      url: typeof r.url === 'string' ? r.url : '',
      description: typeof r.description === 'string' ? r.description : ''
    }))
    .slice(0, 4);

  const readme = generateReadme(data, projects);
  writeFileSync(README_PATH, readme);
  const size = readFileSync(README_PATH).length;
  console.log(`Generated ${README_PATH}: ${size} bytes`);
  console.log('README generation complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
