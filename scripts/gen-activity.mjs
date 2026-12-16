#!/usr/bin/env node

/**
 * Dual-Theme 52-Week Contribution Wave Generator
 * Generates activity.svg (840x215) for dark and light themes.
 *
 * Full 52-week x 7-day heatmap (>= 364 <rect> cells) from
 * data.contributions52w with 5 calibrated monochrome-to-emerald intensity
 * steps per theme, a cyclic column shimmer wave, and streak telemetry.
 */

import { readFileSync, writeFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';
import { escapeXml, getTheme, isSvgSafe, FONT_STACKS } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');

const W = 840;
const H = 215;
const HEADER_H = 38;

const CELL = 13;
const GAP = 3;
const STEP = CELL + GAP;
const GRID_X = 24;
const GRID_Y = 52;
const COLS = 53;

const FALLBACK_LEVELS = Array.from({ length: 364 }, (_, i) => (i % 11 === 0 ? 3 : i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0));

// 5 calibrated intensity steps per theme: monochrome -> emerald
const PALETTES = {
  dark: ['#1b2129', '#0e4429', '#006d32', '#26a641', '#39d353'],
  light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']
};

function loadData() {
  if (existsSync(DATA_FILE)) {
    try {
      return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
      console.error('Warning: could not parse profile-data.json, using defaults');
    }
  }
  return {};
}

function sanitizeContributions(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const clean = list
    .slice(0, COLS * 7)
    .map((d) => Math.max(0, Math.min(4, Math.round(Number(d?.level) || 0))));
  while (clean.length < 364) clean.push(FALLBACK_LEVELS[clean.length % FALLBACK_LEVELS.length]);
  return clean;
}

function computeStreaks(levels) {
  let current = 0;
  let longest = 0;
  let run = 0;
  for (const lv of levels) {
    if (lv > 0) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
  }
  for (let i = levels.length - 1; i >= 0; i--) {
    if (levels[i] > 0) current++;
    else break;
  }
  return { current, longest };
}

function buildHeatmap(palette, accent, levels) {
  const cells = [];
  const shimmer = [];
  for (let w = 0; w < COLS; w++) {
    shimmer.push(
      `<rect class="cw c${w % 13}" x="${GRID_X - 4 + w * STEP}" y="${GRID_Y - 6}" width="${STEP}" height="133" fill="${accent}"/>`
    );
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
  const palette = PALETTES[theme] || PALETTES.dark;
  const levels = sanitizeContributions(data?.contributions52w);
  const { cells, shimmer } = buildHeatmap(palette, t.accent, levels);
  const live = computeStreaks(levels.slice(0, 364));
  const current = Number(data?.stats?.currentStreak) > 0 ? Number(data.stats.currentStreak) : live.current;
  const longest = Number(data?.stats?.longestStreak) > 0 ? Number(data.stats.longestStreak) : live.longest;
  const total = Number(data?.stats?.totalCommits) > 0 ? Number(data.stats.totalCommits) : levels.filter((l) => l > 0).length * 3;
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
  <defs>
    <clipPath id="waveClip"><rect x="0" y="${HEADER_H}" width="${W}" height="${H - HEADER_H}"/></clipPath>
  </defs>
  <rect class="bg" width="${W}" height="${H}"/>
  <rect class="hdr" x="0" y="0" width="${W}" height="${HEADER_H}"/>
  <line class="brd" x1="0" y1="${HEADER_H}" x2="${W}" y2="${HEADER_H}"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" class="brd"/>
  <text class="mono" x="20" y="24" font-size="12.5"><tspan class="acc">//</tspan><tspan class="txt"> 52-WEEK CONTRIBUTION WAVE</tspan></text>
  <text class="mono acc" x="786" y="24" font-size="10" text-anchor="end">CURRENT STREAK: ${current}d</text>
  <text class="mono mut" x="672" y="24" font-size="10" text-anchor="end">LONGEST: ${longest}d</text>
  <text class="mono mut" x="556" y="24" font-size="10" text-anchor="end">TOTAL: ${totalFmt}</text>
  <g class="grid">
  ${cells}
  </g>
  <g clip-path="url(#waveClip)">
  ${shimmer}
  </g>
  <g class="stat">
    <text class="mono mut" x="24" y="203" font-size="9">LESS</text>
    <rect x="50" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${palette[0]}"/>
    <rect x="68" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${palette[1]}"/>
    <rect x="86" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${palette[2]}"/>
    <rect x="104" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${palette[3]}"/>
    <rect x="122" y="195" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${palette[4]}"/>
    <text class="mono mut" x="140" y="203" font-size="9">MORE</text>
    <text class="mono acc" x="816" y="203" font-size="9" text-anchor="end">${escapeXml(peakText)}</text>
  </g>
</svg>`;
}

async function main() {
  const data = loadData();
  for (const theme of ['dark', 'light']) {
    const svg = generateActivitySVG(theme, data);
    if (!isSvgSafe(svg)) {
      console.error(`Error: generated ${theme} activity.svg contains forbidden content`);
      process.exit(1);
    }
    const outputPath = join(PROJECT_ROOT, 'dist', theme, 'activity.svg');
    writeFileSync(outputPath, svg);
    console.log(`Generated ${outputPath}: ${statSync(outputPath).size} bytes`);
  }
  console.log('Activity SVG generation complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
