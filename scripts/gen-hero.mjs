#!/usr/bin/env node

/**
 * Animated Dual-Theme SHAD.AI Hero Generator
 * Left: Vector SHAD.AI emblem. Right: 5 strict bands (32-40px high).
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { getTheme, isSvgSafe, FONT_STACKS, escapeXml, truncate } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');

function loadData() {
  if (existsSync(DATA_FILE)) return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  return { profile: { publicRepos: 0 }, stats: { totalCommits: 0 }, latestActivity: { latestRepo: '...', latestCommitMessage: '...' }, languages: [] };
}

function generateHeroSVG(theme, data) {
  const t = getTheme(theme);
  const repo = truncate(data?.latestActivity?.latestRepo || '...', 14);
  const commit = truncate(data?.latestActivity?.latestCommitMessage || '...', 32);
  const totalCommits = (data?.stats?.totalCommits || 0).toLocaleString();
  const topLang = data?.languages?.[0]?.name || 'TypeScript';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="840" height="230" viewBox="0 0 840 230">
  <style>
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
    @keyframes breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
    .bg { fill: ${t.bg}; }
    .text { fill: ${t.text}; }
    .muted { fill: ${t.muted}; }
    .accent { fill: ${t.accent}; }
    .accentSoft { fill: ${t.accentSoft}; }
    .border { stroke: ${t.border}; }
    .mono { font-family: ${FONT_STACKS.mono}; }
    .sans { font-family: ${FONT_STACKS.sans}; }
  </style>
  <rect class="bg" width="840" height="230"/>
  
  <!-- Left: SHAD.AI Emblem -->
  <g transform="translate(115, 115)">
    <circle r="90" fill="${t.card}" class="border" stroke-width="1"/>
    <circle r="85" fill="none" class="accent" stroke-width="1.5" style="animation: breathe 4s ease-in-out infinite;"/>
    <!-- Octagonal S -->
    <path d="M -30 -30 L 10 -30 L 30 -10 L 30 10 L 10 30 L -10 30 L -30 10 Z" fill="none" class="text" stroke-width="3"/>
    <rect x="15" y="-35" width="10" height="10" class="accent" style="animation: pulse 1.5s ease-in-out infinite;"/>
    <text y="60" class="mono text" font-size="12" text-anchor="middle" font-weight="700">SHAD.AI</text>
  </g>

  <!-- Right Panel -->
  <g transform="translate(236, 0)">
    <!-- Band 1: Status (y=38 baseline for both texts) -->
    <g transform="translate(0, 32)">
      <circle r="4" class="accent" style="animation: pulse 1.6s infinite;"/>
      <text x="12" y="6" class="mono accent" font-size="11" font-weight="700">ONLINE // AI PRODUCT ENGINEERING</text>
      <text x="580" y="6" class="mono muted" font-size="11" text-anchor="end">DELHI, IN · @shadullahpfp</text>
    </g>
    <!-- Band 2: Name -->
    <text x="0" y="82" class="sans text" font-size="28" font-weight="800">MOHAMMAD SHADULLAH</text>
    <!-- Band 3: Role -->
    <text x="0" y="108" class="sans muted" font-size="13">AI Product Engineer · Shipping AI-native products &amp; agentic systems</text>
    <!-- Band 4: Terminal -->
    <g transform="translate(0, 126)">
      <rect width="580" height="32" fill="${t.card}" rx="6" class="border"/>
      <text x="12" y="21" class="mono text" font-size="12">$ latest_push &gt; ${repo}: ${commit}</text>
      <rect x="560" y="10" width="8" height="12" class="accent"/>
    </g>
    <!-- Band 5: Metrics (all pills at y=174, all texts centered at y=194) -->
    <g transform="translate(0, 172)">
      <!-- Pill 1: REPOS (x=0..136) -->
      <rect width="136" height="32" fill="${t.card}" rx="6" class="border"/>
      <text x="68" y="22" class="mono text" font-size="11" text-anchor="middle">REPOS: ${data.profile.publicRepos}</text>
      <!-- Pill 2: TOP LANG (x=148..284) -->
      <rect x="148" width="136" height="32" fill="${t.card}" rx="6" class="border"/>
      <text x="216" y="22" class="mono text" font-size="11" text-anchor="middle">TOP LANG: ${topLang}</text>
      <!-- Pill 3: FOCUS (x=296..432) -->
      <rect x="296" width="136" height="32" fill="${t.card}" rx="6" class="border"/>
      <text x="364" y="22" class="mono text" font-size="11" text-anchor="middle">FOCUS: AI PROD</text>
      <!-- Pill 4: STATUS (x=444..580) -->
      <rect x="444" width="136" height="32" fill="${t.card}" rx="6" class="border"/>
      <text x="512" y="22" class="mono text" font-size="11" text-anchor="middle">STATUS: SHIPPING</text>
    </g>
  </g>
</svg>`;
}

async function main() {
  const data = loadData();
  for (const theme of ['dark', 'light']) {
    const svg = generateHeroSVG(theme, data);
    if (!isSvgSafe(svg)) process.exit(1);
    writeFileSync(join(PROJECT_ROOT, 'dist', theme, 'hero.svg'), svg);
  }
}
main().catch(console.error);