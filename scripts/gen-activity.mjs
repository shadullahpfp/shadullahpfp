#!/usr/bin/env node

/**
 * SHAD.AI 52-Week Contribution Wave - Signal-Orange heatmap.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { getTheme, isSvgSafe, FONT_STACKS, escapeXml } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');
const W = 840, H = 215, HEADER_H = 38;
const CELL = 12, GAP = 3, STEP = CELL + GAP;
const GRID_X = 20, GRID_Y = 52, WEEKS = 53;

function loadData() {
  if (existsSync(DATA_FILE)) return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  return {};
}

function sanitizeContributions(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const clean = list.slice(0, WEEKS * 7).map(d => Math.max(0, Math.min(4, Math.round(Number(d?.level) || 0))));
  while (clean.length < 364) clean.push(0);
  return clean;
}

function computeStreaks(levels) {
  let longest = 0, run = 0;
  for (const lv of levels) { if (lv > 0) { run++; longest = Math.max(longest, run); } else run = 0; }
  let current = 0;
  for (let i = levels.length - 1; i >= 0; i--) { if (levels[i] > 0) current++; else break; }
  return { current, longest };
}

function buildHeatmap(t, levels) {
  const palette = t.heatmap;
  const cells = [], shimmer = [];
  for (let w = 0; w < WEEKS; w++) {
    shimmer.push(`<rect class="cw c${w % 13}" x="${GRID_X - 4 + w * STEP}" y="${GRID_Y - 6}" width="${STEP}" height="133" fill="${t.accent}"/>`);
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d;
      if (idx >= levels.length) break;
      const lv = levels[idx];
      const x = GRID_X + w * STEP;
      const y = GRID_Y + d * STEP;
      cells.push(`<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2.5" fill="${palette[lv]}"/>`);
    }
  }
  return { cells: cells.join('\n  '), shimmer: shimmer.join('\n  ') };
}

function generateActivitySVG(theme, data) {
  const t = getTheme(theme);
  const levels = sanitizeContributions(data?.contributions52w);
  const { cells, shimmer } = buildHeatmap(t, levels);
  const live = computeStreaks(levels.slice(0, 364));
  const current = Number(data?.stats?.currentStreak) > 0 ? Number(data.stats.currentStreak) : live.current;
  const longest = Number(data?.stats?.longestStreak) > 0 ? Number(data.stats.longestStreak) : live.longest;
  const total = Number(data?.stats?.totalCommits) > 0 ? Number(data.stats.totalCommits) : levels.filter(l => l > 0).length * 3;
  const totalFmt = Math.max(0, Math.round(total)).toLocaleString('en-US');
  const peak = Math.max(...levels);
  const peakDay = levels.indexOf(peak);
  const peakText = `PEAK DAY L${peak} / DAY ${peakDay + 1}/365`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .bg { fill: ${t.bg}; }
    .hdr { fill: ${t.card}; }
    .brd { stroke: ${t.border}; }
    .txt { fill: ${t.text}; }
    .mut { fill: ${t.muted}; }
    .acc { fill: ${t.accent}; }
    .mono { font-family: ${FONT_STACKS.mono}; }
    .sans { font-family: ${FONT_STACKS.sans}; }
    .grid { opacity: 0; animation: fadeIn 1s ease-out 0.2s both; }
    .cw { opacity: 0; animation: colWave 2.4s ease-in-out infinite; }
    .c0 { animation-delay: 0s; } .c1 { animation-delay: 0.18s; } .c2 { animation-delay: 0.36s; }
    .c3 { animation-delay: 0.54s; } .c4 { animation-delay: 0.72s; } .c5 { animation-delay: 0.9s; }
    .c6 { animation-delay: 1.08s; } .c7 { animation-delay: 1.26s; } .c8 { animation-delay: 1.44s; }
    .c9 { animation-delay: 1.62s; } .c10 { animation-delay: 1.8s; } .c11 { animation-delay: 1.98s; }
    .c12 { animation-delay: 2.16s; }
    .stat { opacity: 0; animation: fadeIn 0.5s ease-out 0.8s both; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes colWave { 0%, 100% { opacity: 0; } 50% { opacity: 0.07; } }
  </style>
  <defs><clipPath id="waveClip"><rect x="0" y="${HEADER_H}" width="${W}" height="${H - HEADER_H}"/></clipPath></defs>
  <rect class="bg" width="${W}" height="${H}"/>
  <rect class="hdr" x="0" y="0" width="${W}" height="${HEADER_H}"/>
  <line class="brd" x1="0" y1="${HEADER_H}" x2="${W}" y2="${HEADER_H}"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" class="brd"/>
  <text class="mono" x="20" y="24" font-size="12.5"><tspan class="acc">//</tspan><tspan class="txt"> 52-WEEK CONTRIBUTION WAVE</tspan></text>
  <text class="mono acc" x="796" y="24" font-size="10" text-anchor="end">CURRENT STREAK: ${current}d</text>
  <text class="mono mut" x="666" y="24" font-size="10" text-anchor="end">LONGEST: ${longest}d</text>
  <text class="mono mut" x="556" y="24" font-size="10" text-anchor="end">TOTAL: ${totalFmt}</text>
  <g class="grid">${cells}</g>
  <g clip-path="url(#waveClip)">${shimmer}</g>
  <g class="stat">
    <text class="mono mut" x="24" y="203" font-size="9">LESS</text>
    <rect x="50" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${t.heatmap[0]}"/>
    <rect x="68" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${t.heatmap[1]}"/>
    <rect x="86" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${t.heatmap[2]}"/>
    <rect x="104" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${t.heatmap[3]}"/>
    <rect x="122" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${t.heatmap[4]}"/>
    <text class="mono mut" x="140" y="203" font-size="9">MORE</text>
    <text class="mono acc" x="816" y="203" font-size="9" text-anchor="end">${escapeXml(peakText)}</text>
  </g>
</svg>`;
}

async function main() {
  const data = loadData();
  for (const theme of ['dark', 'light']) {
    const svg = generateActivitySVG(theme, data);
    if (!isSvgSafe(svg)) process.exit(1);
    writeFileSync(join(PROJECT_ROOT, 'dist', theme, 'activity.svg'), svg);
  }
}
main().catch(console.error);
