#!/usr/bin/env node

/**
 * Dual-Theme Clickable Project Card Generator
 * Generates project-1.svg .. project-4.svg (412x155) for dark and light themes.
 *
 * Each card: index pill + bold monospace repo name + telemetry arrow,
 * 2-line smart-wrapped description, bottom metadata bar with language dot,
 * star count and active status pill. Staggered reveal + corner-dot pulse.
 */

import { readFileSync, writeFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';
import { featuredProjects } from '../config/profile.config.mjs';
import { escapeXml, truncate, getTheme, isSvgSafe, FONT_STACKS } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');

const W = 412;
const H = 155;
const NAME_MAX = 30;        // repo name chars (14px mono, fits 58..380px)
const DESC_MAX_CHARS = 58;  // per description line (10.5px sans, fits 380px)
const DESC_MAX_LINES = 2;
const LANG_MAX = 14;

function loadData() {
  if (existsSync(DATA_FILE)) {
    try {
      return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
      console.error('Warning: could not parse profile-data.json, using config fallback');
    }
  }
  return {};
}

function getProjects(data) {
  const repos = Array.isArray(data?.featuredRepos) ? data.featuredRepos : [];
  const list = repos
    .filter((r) => r && typeof r.title === 'string' && r.title.trim())
    .map((r) => ({
      title: r.title.trim(),
      url: typeof r.url === 'string' ? r.url : '',
      description: typeof r.description === 'string' ? r.description : '',
      stars: Math.max(0, Math.round(Number(r.stars) || 0)),
      language: typeof r.language === 'string' && r.language.trim() ? r.language.trim() : 'Code',
      languageColor: typeof r.languageColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(r.languageColor) ? r.languageColor : '#39d353'
    }))
    .slice(0, 4);

  if (list.length === 4) return list;

  const fill = (Array.isArray(featuredProjects) ? featuredProjects : [])
    .filter((p) => p && typeof p.title === 'string' && !list.some((l) => l.title === p.title))
    .map((p) => ({
      title: p.title,
      url: typeof p.url === 'string' ? p.url : '',
      description: typeof p.description === 'string' ? p.description : '',
      stars: 0,
      language: 'TypeScript',
      languageColor: '#2b7489'
    }));

  return [...list, ...fill].slice(0, 4);
}

/**
 * Greedy word-wrap that never exceeds maxLines lines of maxChars chars.
 * Appends an ellipsis when content had to be dropped.
 */
function wrapText(text, maxChars = DESC_MAX_CHARS, maxLines = DESC_MAX_LINES) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  const consumed = lines.join(' ').length;
  const total = words.join(' ').length;
  if (lines.length > 0 && consumed < total) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = last.slice(0, Math.max(0, maxChars - 3)).trimEnd() + '...';
  }
  while (lines.length < maxLines) lines.push('');
  return lines.slice(0, maxLines);
}

function buildProjectSVG(theme, repo, index) {
  const t = getTheme(theme);
  const name = escapeXml(truncate(String(repo.title), NAME_MAX));
  const descLines = wrapText(repo.description).map((l) => escapeXml(l));
  const lang = escapeXml(truncate(String(repo.language), LANG_MAX));
  const stars = Math.max(0, Math.round(Number(repo.stars) || 0)).toLocaleString('en-US');
  const indexPill = String(index + 1).padStart(2, '0');
  const delay = (index * 0.12).toFixed(2);
  const langColor = repo.languageColor;
  const starX = 31 + lang.length * 6.2 + 16;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .bg { fill: ${t.bg}; }
    .brd { stroke: ${t.border}; }
    .pill { fill: ${t.card}; stroke: ${t.border}; }
    .txt { fill: ${t.text}; }
    .mut { fill: ${t.muted}; }
    .acc { fill: ${t.accent}; }
    .mono { font-family: ${FONT_STACKS.mono}; }
    .sans { font-family: ${FONT_STACKS.sans}; }
    .cardG { opacity: 0; animation: cardIn 0.6s ease-out ${delay}s both; }
    .dotP { animation: dotPulse 2.2s ease-in-out infinite; }
    .arr { animation: arrPulse 2.6s ease-in-out infinite; }
    @keyframes cardIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes dotPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
    @keyframes arrPulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
  </style>
  <g class="cardG">
    <rect class="bg" width="${W}" height="${H}"/>
    <rect class="pill" x="16" y="13" width="32" height="20" rx="10"/>
    <text class="mono acc" x="32" y="27" font-size="10.5" font-weight="700" text-anchor="middle">${indexPill}</text>
    <text class="mono txt" x="58" y="28" font-size="14" font-weight="700">${name}</text>
    <text class="arr mono acc" x="392" y="28" font-size="15" text-anchor="end">&#8599;</text>
    <line class="brd" x1="16" y1="44" x2="396" y2="44" opacity="0.7"/>
    <text class="sans mut" x="16" y="68" font-size="10.5">${descLines[0]}</text>
    <text class="sans mut" x="16" y="84" font-size="10.5">${descLines[1]}</text>
    <circle cx="20" cy="128" r="4.5" fill="${langColor}"/>
    <text class="sans txt" x="31" y="132" font-size="11">${lang}</text>
    <text class="mono mut" x="${starX}" y="132" font-size="11">&#9733; ${stars}</text>
    <rect class="pill" x="322" y="118" width="74" height="20" rx="10"/>
    <circle class="dotP" cx="335" cy="128" r="3" fill="${t.accent}"/>
    <text class="mono acc" x="390" y="131.5" font-size="9" font-weight="700" text-anchor="end">ACTIVE</text>
  </g>
</svg>`;
}

async function main() {
  const data = loadData();
  const projects = getProjects(data);
  if (projects.length !== 4) {
    console.error(`Error: expected 4 featured projects, got ${projects.length}`);
    process.exit(1);
  }

  for (const theme of ['dark', 'light']) {
    for (let i = 0; i < projects.length; i++) {
      const svg = buildProjectSVG(theme, projects[i], i);
      if (!isSvgSafe(svg)) {
        console.error(`Error: generated ${theme} project-${i + 1}.svg contains forbidden content`);
        process.exit(1);
      }
      const outputPath = join(PROJECT_ROOT, 'dist', theme, `project-${i + 1}.svg`);
      writeFileSync(outputPath, svg);
      console.log(`Generated ${outputPath}: ${statSync(outputPath).size} bytes`);
    }
  }
  console.log('Project card SVG generation complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
