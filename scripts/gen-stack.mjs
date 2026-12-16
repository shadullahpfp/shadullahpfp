#!/usr/bin/env node

/**
 * Dual-Theme Core Engineering Stack Generator
 * Generates stack.svg (840x185) for dark and light themes.
 *
 * Auto-lays out the techStack from config/profile.config.mjs into evenly
 * spaced bordered monochrome pill tiles with exact text-fit widths, staggered
 * entrance animation and a slow diagonal ambient highlight shimmer.
 */

import { writeFileSync, statSync } from 'fs';
import { join } from 'path';
import { techStack } from '../config/profile.config.mjs';
import { escapeXml, truncate, getTheme, isSvgSafe, FONT_STACKS } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();

const W = 840;
const H = 185;
const HEADER_H = 38;

// Monospace glyph advance estimate for 12px system monospace (~0.61em)
const CHAR_W = 7.3;
const PAD_X = 15;
const TILE_H = 32;
const GAP_X = 10;
const GAP_Y = 12;
const ROW_START = 52;
const START_X = 20;
const MAX_X = 820;

const FALLBACK_STACK = ['TypeScript', 'Python', 'Docker', 'Node.js'];

function sanitizeStack() {
  const list = Array.isArray(techStack) ? techStack : [];
  const clean = list
    .filter((s) => typeof s === 'string' && s.trim())
    .map((s) => truncate(s.trim(), 20))
    .slice(0, 18);
  return clean.length ? clean : FALLBACK_STACK;
}

function layoutTiles(items) {
  const tiles = [];
  let x = START_X;
  let y = ROW_START;
  for (let i = 0; i < items.length; i++) {
    const label = items[i];
    const w = Math.ceil(label.length * CHAR_W + PAD_X * 2);
    if (x + w > MAX_X) {
      x = START_X;
      y += TILE_H + GAP_Y;
    }
    tiles.push({ label, x, y, w, i });
    x += w + GAP_X;
  }
  return tiles;
}

function buildTiles(tiles) {
  return tiles
    .map(({ label, x, y, w, i }) => {
      const cx = x + w / 2;
      return `<g class="tile" style="animation-delay: ${(i * 0.06).toFixed(2)}s">
    <rect class="tileBox" x="${x}" y="${y}" width="${w}" height="${TILE_H}" rx="16"/>
    <text class="mono txt" x="${cx}" y="${y + 20.5}" font-size="12" text-anchor="middle">${escapeXml(label)}</text>
  </g>`;
    })
    .join('\n  ');
}

function generateStackSVG(theme) {
  const t = getTheme(theme);
  const items = sanitizeStack();
  const tiles = layoutTiles(items);
  const pillText = `${items.length} TECHNOLOGIES`;
  const pillW = pillText.length * 6 + 20;
  const pillX = 820 - pillW;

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
    .tileBox { fill: ${t.card}; stroke: ${t.border}; }
    .tile { opacity: 0; animation: tileIn 0.5s ease-out both; }
    .sheen { animation: sweep 6s ease-in-out infinite; }
    @keyframes tileIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes sweep { 0% { transform: translateX(0); } 45%, 100% { transform: translateX(1180px); } }
  </style>
  <defs>
    <linearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${t.accent}" stop-opacity="0"/>
      <stop offset="0.5" stop-color="${t.accent}" stop-opacity="0.09"/>
      <stop offset="1" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="contentClip"><rect x="0" y="${HEADER_H}" width="${W}" height="${H - HEADER_H}"/></clipPath>
  </defs>
  <rect class="bg" width="${W}" height="${H}"/>
  <rect class="hdr" x="0" y="0" width="${W}" height="${HEADER_H}"/>
  <line class="brd" x1="0" y1="${HEADER_H}" x2="${W}" y2="${HEADER_H}"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" class="brd"/>
  <text class="mono" x="20" y="24" font-size="12.5"><tspan class="acc">//</tspan><tspan class="txt"> CORE ENGINEERING STACK</tspan></text>
  <rect x="${pillX}" y="10" width="${pillW}" height="20" rx="10" fill="none" stroke="${t.accent}" stroke-opacity="0.55"/>
  <text class="mono acc" x="${pillX + pillW / 2}" y="24" font-size="10" text-anchor="middle">${pillText}</text>
  ${buildTiles(tiles)}
  <g clip-path="url(#contentClip)">
    <path class="sheen" d="M -160 28 L -50 28 L -110 215 L -220 215 Z" fill="url(#sheenGrad)"/>
  </g>
</svg>`;
}

async function main() {
  for (const theme of ['dark', 'light']) {
    const svg = generateStackSVG(theme);
    if (!isSvgSafe(svg)) {
      console.error(`Error: generated ${theme} stack.svg contains forbidden content`);
      process.exit(1);
    }
    const outputPath = join(PROJECT_ROOT, 'dist', theme, 'stack.svg');
    writeFileSync(outputPath, svg);
    console.log(`Generated ${outputPath}: ${statSync(outputPath).size} bytes`);
  }
  console.log('Stack SVG generation complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
