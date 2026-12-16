#!/usr/bin/env node

/**
 * Animated Dual-Theme Git Timeline Generator
 * Generates timeline.svg (840x270) for dark and light themes.
 *
 * Renders the milestones from config/profile.config.mjs along an animated
 * vertical git branch rail: glowing commit nodes, monospace hashes, date
 * pills, titles and subtitles. Newest milestone first (git log semantics).
 */

import { readFileSync, writeFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';
import { milestones } from '../config/profile.config.mjs';
import { escapeXml, truncate, getTheme, isSvgSafe, FONT_STACKS } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');

const W = 840;
const H = 270;
const HEADER_H = 42;
const RAIL_X = 46;
const ROW_H = 42;
const FIRST_CY = 69;

// Deterministic short commit hashes, newest row first
const HASHES = ['a7f3c1d', '91e4b02', '4c8f7ad', 'b2d90e6', '77a1c3f'];

const FALLBACK_MILESTONES = [
  { text: 'First commit - project initialized', date: '2024-01' },
  { text: 'Backend foundations - APIs shipped', date: '2024-06' },
  { text: 'Full-Stack growth - web apps scaled', date: '2024-10' },
  { text: 'Open-Source AI automation - tooling live', date: '2024-12' },
  { text: 'AI-Native shipping cadence', date: '2025-01' }
];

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

/**
 * Split a milestone text into a crisp title and a concise subtitle.
 * Handles "Title - subtitle" and "Title: subtitle" forms.
 */
function splitMilestone(text, fallbackHash) {
  const t = typeof text === 'string' ? text.trim() : '';
  const dashMatch = t.match(/^(.+?)\s+-\s+(.+)$/);
  if (dashMatch) return { title: dashMatch[1], subtitle: dashMatch[2] };
  const colonMatch = t.match(/^(.+?):\s+(.+)$/);
  if (colonMatch) return { title: colonMatch[1], subtitle: colonMatch[2] };
  return { title: t, subtitle: `commit ${fallbackHash} pushed to main` };
}

/**
 * Milestones ordered newest-first along the rail.
 */
function orderedMilestones() {
  let list = Array.isArray(milestones) && milestones.length
    ? milestones.slice()
    : FALLBACK_MILESTONES.slice();
  list = list.filter((m) => m && typeof m.text === 'string');
  list.sort((a, b) => String(a?.date || '').localeCompare(String(b?.date || '')));
  list.reverse();
  return list;
}

/**
 * Build the SVG markup for one timeline row.
 */
function buildRow(m, i, t) {
  const cy = FIRST_CY + i * ROW_H;
  const hash = HASHES[i % HASHES.length];
  const isHead = i === 0;
  const { title, subtitle } = splitMilestone(m?.text, hash);
  const date = escapeXml(truncate(String(m?.date || ''), 10));

  const outer = isHead
    ? `<circle cx="${RAIL_X}" cy="${cy}" r="15" fill="none" stroke="${t.accent}" stroke-opacity="0.15" stroke-width="2"/>`
    : '';
  const haloClass = isHead ? 'halo' : 'haloStill';
  const haloOpacity = isHead ? '0.18' : '0.12';
  const nodeR = isHead ? '5.5' : '4.5';
  const hashClass = isHead ? 'mono acc' : 'mono mut';
  const hashFontWeight = isHead ? ' font-weight="700"' : '';

  return `<g class="row r${i}">
    ${outer}
    <circle class="${haloClass}" cx="${RAIL_X}" cy="${cy}" r="9" fill="${t.accent}" opacity="${haloOpacity}"/>
    <circle cx="${RAIL_X}" cy="${cy}" r="${nodeR}" fill="${t.accent}"/>
    <text class="${hashClass}" x="72" y="${cy + 4}" font-size="11"${hashFontWeight}>${escapeXml(hash)}</text>
    <rect class="pillBox" x="126" y="${cy - 9}" width="58" height="18" rx="9"/>
    <text class="mono mut" x="155" y="${cy + 3.5}" font-size="10" text-anchor="middle">${date}</text>
    <text class="sans txt" x="204" y="${cy - 2}" font-size="13" font-weight="600">${escapeXml(truncate(title, 38))}</text>
    <text class="sans mut" x="204" y="${cy + 15}" font-size="11">${escapeXml(truncate(subtitle, 44))}</text>
  </g>`;
}

function generateTimelineSVG(theme) {
  const t = getTheme(theme);
  const rows = orderedMilestones().map((m, i) => buildRow(m, i, t));

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .bg { fill: ${t.bg}; }
    .hdr { fill: ${t.card}; }
    .brd { stroke: ${t.border}; }
    .txt { fill: ${t.text}; }
    .mut { fill: ${t.muted}; }
    .acc { fill: ${t.accent}; }
    .pillBox { fill: ${t.bg}; stroke: ${t.border}; }
    .mono { font-family: ${FONT_STACKS.mono}; }
    .sans { font-family: ${FONT_STACKS.sans}; }
    .rail { stroke: ${t.accent}; stroke-opacity: 0.35; stroke-width: 2; stroke-dasharray: 5 7; animation: railFlow 1.6s linear infinite; }
    .branch { fill: none; stroke: ${t.muted}; stroke-width: 1.2; stroke-dasharray: 3 4; opacity: 0.55; }
    .row { opacity: 0; animation: rowIn 0.6s ease-out both; }
    .r0 { animation-delay: 0s; }
    .r1 { animation-delay: 0.25s; }
    .r2 { animation-delay: 0.5s; }
    .r3 { animation-delay: 0.75s; }
    .r4 { animation-delay: 1s; }
    .halo { animation: breathe 2.6s ease-in-out infinite; }
    @keyframes railFlow { to { stroke-dashoffset: -12; } }
    @keyframes rowIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes breathe { 0%, 100% { opacity: 0.1; } 50% { opacity: 0.42; } }
  </style>
  <rect class="bg" width="${W}" height="${H}"/>
  <rect class="hdr" x="0" y="0" width="${W}" height="${HEADER_H}"/>
  <line class="brd" x1="0" y1="${HEADER_H}" x2="${W}" y2="${HEADER_H}"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" class="brd"/>
  <text class="mono" x="20" y="26" font-size="12.5"><tspan class="acc">$</tspan><tspan class="txt"> git log --graph --oneline --decorate</tspan></text>
  <rect x="728" y="11" width="92" height="20" rx="10" fill="none" stroke="${t.accent}" stroke-opacity="0.55"/>
  <text class="mono acc" x="774" y="25" font-size="10" text-anchor="middle">HEAD -&gt; main</text>
  <line class="rail" x1="${RAIL_X}" y1="58" x2="${RAIL_X}" y2="248"/>
  <path class="branch" d="M ${RAIL_X} 111 C 78 111, 78 69, ${RAIL_X} 69"/>
  <text class="mono mut" x="74" y="94" font-size="9" opacity="0.8">feature/b-tech-26</text>
  ${rows.join('\n  ')}
</svg>`;
}

async function main() {
  loadData();
  for (const theme of ['dark', 'light']) {
    const svg = generateTimelineSVG(theme);
    if (!isSvgSafe(svg)) {
      console.error(`Error: generated ${theme} timeline.svg contains forbidden content`);
      process.exit(1);
    }
    const outputPath = join(PROJECT_ROOT, 'dist', theme, 'timeline.svg');
    writeFileSync(outputPath, svg);
    console.log(`Generated ${outputPath}: ${statSync(outputPath).size} bytes`);
  }
  console.log('Timeline SVG generation complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
