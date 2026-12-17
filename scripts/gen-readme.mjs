#!/usr/bin/env node

/**
 * SHAD.AI README Generator - Studio-grade, zero-JS-leak, zero-clutter.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { profile, socials } from '../config/profile.config.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');
const README_PATH = join(PROJECT_ROOT, 'README.md');

const FULL_CARDS = ['hero', 'timeline', 'telemetry', 'stack', 'activity'];

function loadData() {
  if (existsSync(DATA_FILE)) return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  return {};
}

function isValidUrl(url) {
  return typeof url === 'string' && /^https?:\/\/\S+$/.test(url.trim()) && url.trim() !== '#';
}

function pictureBlock(card, alt) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/${card}.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/${card}.svg" />
  <img alt="${alt}" src="./dist/dark/${card}.svg" width="840" />
</picture>`;
}

function buildProjectsGrid(projects) {
  const username = profile?.username || 'shadullahpfp';
  const cell = (repo, i) => {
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
  <tr>${cell(projects[0] || {title: 'Project', url: ''}, 0)}${cell(projects[1] || {title: 'Project', url: ''}, 1)}</tr>
  <tr>${cell(projects[2] || {title: 'Project', url: ''}, 2)}${cell(projects[3] || {title: 'Project', url: ''}, 3)}</tr>
</table>`;
}

function buildSocialStrip() {
  const entries = [];
  if (isValidUrl(socials?.github)) entries.push(`[GitHub](${socials.github})`);
  else if (profile?.username) entries.push(`[GitHub](https://github.com/${profile.username})`);
  if (isValidUrl(socials?.instagram)) entries.push(`[Instagram](${socials.instagram})`);
  if (isValidUrl(socials?.youtube)) entries.push(`[YouTube](${socials.youtube})`);
  if (isValidUrl(socials?.leetcode)) entries.push(`[LeetCode](${socials.leetcode})`);
  if (entries.length === 0) return '';
  return `## Connect\n\n${entries.join(' &nbsp;•&nbsp; ')}`;
}

function generateReadme(data, projects) {
  const cards = FULL_CARDS.map((card, i) => {
    const alt = ['Hero', 'Git Timeline', 'System Telemetry', 'Core Engineering Stack', '52-Week Contribution Wave'][i];
    return pictureBlock(card, alt);
  }).join('\n\n');

  return `${cards}

### Selected Builds

${buildProjectsGrid(projects)}

---

<div align="center">

${buildSocialStrip()}

</div>`;
}

async function main() {
  const data = loadData();
  const projects = (Array.isArray(data?.featuredRepos) ? data.featuredRepos : [])
    .filter(r => r && typeof r.title === 'string')
    .map(r => ({ title: r.title, url: typeof r.url === 'string' ? r.url : '' }))
    .slice(0, 4);
  const readme = generateReadme(data, projects);
  writeFileSync(README_PATH, readme);
  console.log(`Generated ${README_PATH}: ${readme.length} bytes`);
}
main().catch(console.error);
