#!/usr/bin/env node

/**
 * Animated Dual-Theme Hero Generator
 * Generates hero.svg for dark and light themes
 */

import { readFileSync, writeFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';
import { escapeXml, truncate, getTheme, isSvgSafe, FONT_STACKS } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');
const AVATAR_PATH = join(PROJECT_ROOT, 'assets', 'avatar.jpg');
const AVATAR_JPEG_PATH = join(PROJECT_ROOT, 'assets', 'avatar.jpeg');
const AVATAR_PNG_PATH = join(PROJECT_ROOT, 'assets', 'avatar.png');

/**
 * Generate the halftone matrix grid pattern
 */
function generateGridPattern(size = 36) {
  const cells = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = col * 5;
      const y = row * 5;
      const r = (row + col) % 3 === 0 ? 1.5 : 1;
      const opacity = 0.3 + ((row * 7 + col * 11) % 70) / 100;
      cells.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#6e7681" opacity="${opacity.toFixed(3)}"/>`);
    }
  }
  return cells.join('\n    ');
}

/**
 * Generate cyber-radar signal matrix pattern
 */
function generateRadarPattern() {
  const circles = [];
  const rings = 5;
  
  // Concentric rings
  for (let i = 0; i < rings; i++) {
    const r = 30 + i * 10;
    const opacity = 0.2 - i * 0.04;
    circles.push(`<circle cx="90" cy="90" r="${r}" fill="none" stroke="#39d353" stroke-width="1" opacity="${opacity.toFixed(3)}"/>`);
  }
  
  // Radial lines
  for (let i = 0; i < 12; i++) {
    const angle = (i * 30) * Math.PI / 180;
    const x1 = 90 + Math.cos(angle) * 15;
    const y1 = 90 + Math.sin(angle) * 15;
    const x2 = 90 + Math.cos(angle) * 60;
    const y2 = 90 + Math.sin(angle) * 60;
    circles.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#39d353" stroke-width="0.8" opacity="0.4"/>`);
  }
  
  // Center pulse
  circles.push('<circle cx="90" cy="90" r="8" fill="#39d353" opacity="0.8"/>');
  
  return circles.join('\n    ');
}

/**
 * Generate hero SVG content
 * @param {string} theme - 'dark' or 'light'
 * @param {object} data - profile data
 * @returns {string} SVG markup
 */
function generateHeroSVG(theme, data) {
  const t = getTheme(theme);
  
  const latestRepo = truncate(data?.latestActivity?.latestRepo || 'shadullahpfp', 14);
  const latestCommit = truncate(data?.latestActivity?.latestCommitMessage || 'Initial commit', 32);
  const totalRepos = data?.profile?.publicRepos || 0;
  const streak = data?.stats?.currentStreak || 0;
  const topLang = data?.languages?.[0]?.name || 'TypeScript';
  
  // Get avatar if exists, otherwise use radar pattern
  const hasAvatar = existsSync(AVATAR_PATH) || existsSync(AVATAR_JPEG_PATH) || existsSync(AVATAR_PNG_PATH);
  const leftPanelContent = hasAvatar ? 
    `<!-- Avatar would be sampled here by build process -->` +
    generateGridPattern() :
    generateRadarPattern();
  
  const roleText = escapeXml("Full-Stack, AI & Cyber Security Engineer");
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 230" width="840" height="230">
  <style>
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes pulse { 0%, 100% { opacity: 0.8; } 50% { opacity: 1; } }
    @keyframes blink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }
    @keyframes gridShimmer { 0% { opacity: 0.3; } 50% { opacity: 0.6; } 100% { opacity: 0.3; } }
    .bg { fill: ${t.bg}; }
    .card { fill: ${t.card}; }
    .border { stroke: ${t.border}; }
    .text { fill: ${t.text}; }
    .muted { fill: ${t.muted}; }
    .accent { fill: ${t.accent}; }
    .monospace { font-family: ${FONT_STACKS.mono}; }
    .sans { font-family: ${FONT_STACKS.sans}; }
  </style>
  <rect class="bg" width="840" height="230"/>
  
  <!-- Left Panel: Halftone Matrix / Cyber-Radar -->
  <g class="accent" style="animation: fadeIn 0.8s ease-out forwards;">
    <rect x="20" y="20" width="180" height="180" class="card" rx="12" ry="12"/>
    <circle cx="90" cy="90" r="82" fill="none" class="border"/>
    <g style="animation: gridShimmer 6s ease-in-out infinite;">
      ${leftPanelContent}
    </g>
  </g>
  
  <!-- Right Panel: Telemetry & Identity -->
  <g style="animation: fadeIn 1s ease-out 0.3s forwards;" transform="translate(220, 20)">
    <!-- Status Bar -->
    <g>
      <rect x="0" y="0" width="380" height="28" class="card" rx="6" ry="6"/>
      <circle cx="14" cy="14" r="6" class="accent" style="animation: pulse 2s infinite;"/>
      <text x="26" y="18" class="text monospace" font-size="12">&#x25CF; ONLINE // TELEMETRY ACTIVE</text>
      <text x="220" y="18" class="muted" font-size="12">DELHI, IN</text>
      <text x="374" y="18" class="muted" font-size="12" text-anchor="end">@${latestRepo}</text>
    </g>
    
    <!-- Hero Typography -->
    <g y="45">
      <text x="0" class="text sans" font-size="20" font-weight="700">MOHAMMAD SHADULLAH</text>
      <text x="0" y="22" class="muted sans" font-size="14">// SUFIYAN</text>
      <text x="0" y="40" class="muted sans" font-size="13">${roleText}</text>
    </g>
    
    <!-- Latest Push Terminal Strip -->
    <g y="85">
      <rect x="0" y="0" width="380" height="36" class="card" rx="6" ry="6"/>
      <rect x="2" y="2" width="376" height="32" class="bg"/>
      <text x="6" y="20" class="text monospace" font-size="11">&#x3E; ${latestRepo}: ${latestCommit}</text>
      <circle cx="370" cy="18" r="3" class="accent" style="animation: blink 1.5s step-start infinite;"/>
    </g>
    
    <!-- Micro Metrics Strip -->
    <g y="125">
      <rect x="0" y="0" width="380" height="28" class="card" rx="6" ry="6"/>
      <rect x="4" y="4" width="88" height="20" class="bg" rx="3" ry="3"/>
      <text x="10" y="18" class="text monospace" font-size="11">REPOS: ${totalRepos}</text>
      <rect x="98" y="4" width="88" height="20" class="bg" rx="3" ry="3"/>
      <text x="104" y="18" class="text monospace" font-size="11">STREAK: ${streak}d</text>
      <rect x="192" y="4" width="92" height="20" class="bg" rx="3" ry="3"/>
      <text x="198" y="18" class="text monospace" font-size="11">LANG: ${escapeXml(truncate(topLang, 6))}</text>
      <rect x="286" y="4" width="84" height="20" class="bg" rx="3" ry="3"/>
      <text x="292" y="18" class="text monospace" font-size="11">STATUS: ACTIVE</text>
    </g>
  </g>
</svg>`;
}

/**
 * Main entry point
 */
async function main() {
  let data = null;
  
  // Load profile data
  if (existsSync(DATA_FILE)) {
    try {
      data = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    } catch (e) {
      console.error('Warning: Could not parse profile-data.json, using defaults');
    }
  }
  
  if (!data) {
    console.log('Warning: No profile data available, using defaults');
    data = {
      profile: { publicRepos: 0 },
      stats: { currentStreak: 0 },
      latestActivity: { latestRepo: 'shadullahpfp', latestCommitMessage: 'Initial commit' },
      languages: [{ name: 'TypeScript' }]
    };
  }
  
  // Generate both themes
  for (const theme of ['dark', 'light']) {
    const svg = generateHeroSVG(theme, data);
    
    // Validate SVG safety
    if (!isSvgSafe(svg)) {
      console.error(`Error: Generated ${theme} SVG contains forbidden content`);
      process.exit(1);
    }
    
    const outputPath = join(PROJECT_ROOT, 'dist', theme, 'hero.svg');
    writeFileSync(outputPath, svg);
    
    const stats = statSync(outputPath);
    console.log(`Generated ${outputPath}: ${stats.size} bytes`);
  }
  
  console.log('Hero SVG generation complete');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});