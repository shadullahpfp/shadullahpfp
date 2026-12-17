#!/usr/bin/env node

/**
 * SHAD.AI Project Cards - Signal-Orange index pill, obsidian/bone surface.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { getTheme, getLanguagePalette, isSvgSafe, FONT_STACKS, escapeXml, truncate } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');
const W = 412, H = 155;

function loadData() {
  if (existsSync(DATA_FILE)) return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  return {};
}

function getProjects(data) {
  const repos = Array.isArray(data?.featuredRepos) ? data.featuredRepos : [];
  return repos.filter(r => r && typeof r.title === 'string').map(r => ({
    title: r.title.trim(),
    url: typeof r.url === 'string' ? r.url : '',
    description: typeof r.description === 'string' ? r.description : '',
    stars: Math.max(0, Math.round(Number(r.stars) || 0)),
    language: typeof r.language === 'string' && r.language.trim() ? r.language.trim() : 'Code'
  })).slice(0, 4);
}

function wrapText(text, maxChars = 58, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = [];
  for (const w of words) {
    const cand = cur.length ? cur.join(' ') + ' ' + w : w;
    if (cand.length <= maxChars) cur.push(w);
    else { lines.push(cur.join(' ')); cur = [w]; if (lines.length === maxLines) break; }
  }
  if (cur.length && lines.length < maxLines) lines.push(cur.join(' '));
  const used = lines.join(' ').length, total = words.join(' ').length;
  if (lines.length && used < total) lines[lines.length - 1] = lines[lines.length - 1].slice(0, maxChars - 3).trimEnd() + '...';
  while (lines.length < maxLines) lines.push('');
  return lines.slice(0, maxLines);
}

function buildProjectSVG(theme, repo, index) {
  const t = getTheme(theme);
  const lp = getLanguagePalette(theme);
  const langColor = repo.language ? lp[repo.language.length % lp.length] : lp[0];
  const name = escapeXml(truncate(String(repo.title), 30));
  const descLines = wrapText(repo.description).map(l => escapeXml(l));
  const lang = escapeXml(truncate(String(repo.language), 14));
  const stars = Math.max(0, Math.round(Number(repo.stars) || 0)).toLocaleString('en-US');
  const indexPill = String(index + 1).padStart(2, '0');
  const delay = (index * 0.12).toFixed(2);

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
    @keyframes cardIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes dotPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
  </style>
  <g class="cardG">
    <rect class="bg" width="${W}" height="${H}"/>
    <rect class="pill" x="16" y="13" width="32" height="20" rx="10"/>
    <text class="mono acc" x="32" y="27" font-size="10.5" font-weight="700" text-anchor="middle">${indexPill}</text>
    <text class="mono txt" x="58" y="28" font-size="14" font-weight="700">${name}</text>
    <line class="brd" x1="16" y1="44" x2="396" y2="44" opacity="0.7"/>
    <text class="sans mut" x="16" y="68" font-size="10.5">${descLines[0]}</text>
    <text class="sans mut" x="16" y="84" font-size="10.5">${descLines[1]}</text>
    <circle cx="20" cy="128" r="4.5" fill="${langColor}"/>
    <text class="sans txt" x="31" y="132" font-size="11">${lang}</text>
    <text class="mono mut" x="396" y="132" font-size="11" text-anchor="end">&#9733; ${stars}</text>
    <rect class="pill" x="322" y="118" width="74" height="20" rx="10"/>
    <circle class="dotP" cx="335" cy="128" r="3" fill="${t.accent}"/>
    <text class="mono acc" x="390" y="131.5" font-size="9" font-weight="700" text-anchor="end">ACTIVE</text>
  </g>
</svg>`;
}

async function main() {
  const data = loadData();
  const projects = getProjects(data);
  if (projects.length !== 4) process.exit(1);
  for (const theme of ['dark', 'light']) {
    for (let i = 0; i < projects.length; i++) {
      const svg = buildProjectSVG(theme, projects[i], i);
      if (!isSvgSafe(svg)) process.exit(1);
      writeFileSync(join(PROJECT_ROOT, 'dist', theme, `project-${i + 1}.svg`), svg);
    }
  }
}
main().catch(console.error);
