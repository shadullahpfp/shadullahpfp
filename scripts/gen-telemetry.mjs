#!/usr/bin/env node

/**
 * Dual-Theme Cyber Telemetry Generator
 * Generates telemetry.svg (840x230) for dark and light themes.
 *
 * Left column: 30-day commit velocity sparkline (animated stroke reveal +
 * glowing live endpoint) over a 4-stat telemetry strip.
 * Right column: language breakdown segmented bar + 2-column legend.
 */

import { readFileSync, writeFileSync, existsSync, statSync } from 'fs';
import { join } from 'path';
import { escapeXml, truncate, getTheme, isSvgSafe, FONT_STACKS } from './svg-utils.mjs';

const PROJECT_ROOT = process.cwd();
const DATA_FILE = join(PROJECT_ROOT, 'data', 'profile-data.json');

const W = 840;
const H = 230;
const HEADER_H = 38;

const PLOT = { x0: 36, x1: 436, yBase: 152, span: 58 };
const BAR = { x: 484, y: 82, w: 320, h: 14 };

const FALLBACK_LANGS = [
  { name: 'TypeScript', percent: 34, color: '#39d353' },
  { name: 'Python', percent: 26, color: '#2ea043' },
  { name: 'JavaScript', percent: 22, color: '#238636' },
  { name: 'Shell', percent: 10, color: '#196c2e' },
  { name: 'Dockerfile', percent: 8, color: '#0f4429' }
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

function sanitizeVelocity(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const clean = list
    .map((v) => Math.max(0, Math.round(Number(v) || 0)))
    .slice(0, 30);
  while (clean.length < 30) clean.push(0);
  return clean;
}

function sanitizeLanguages(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const clean = list
    .filter((l) => l && typeof l.name === 'string' && l.name.trim())
    .map((l) => ({
      name: l.name.trim(),
      percent: Math.max(0, Math.min(100, Math.round(Number(l.percent) || 0))),
      color: typeof l.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(l.color) ? l.color : '#39d353'
    }))
    .slice(0, 6);
  return clean.length ? clean : FALLBACK_LANGS;
}

function fmt(n) {
  return Math.max(0, Math.round(Number(n) || 0)).toLocaleString('en-US');
}

/**
 * Catmull-Rom -> cubic bezier smooth path through the data points.
 */
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1);
    const c1y = (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1);
    const c2x = (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1);
    const c2y = (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1);
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function buildSparkline(velocity) {
  const maxV = Math.max(...velocity, 1);
  const pts = velocity.map((v, i) => {
    const x = PLOT.x0 + (i * (PLOT.x1 - PLOT.x0)) / (velocity.length - 1);
    const y = PLOT.yBase - (v / maxV) * PLOT.span;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  const line = smoothPath(pts);
  const area = `${line} L ${PLOT.x1} ${PLOT.yBase + 4} L ${PLOT.x0} ${PLOT.yBase + 4} Z`;
  const last = pts[pts.length - 1];
  return { line, area, last };
}

function buildStatStrip(data) {
  const stats = [
    ['COMMITS', data?.stats?.totalCommits],
    ['PRS', data?.stats?.totalPRs],
    ['STARS', data?.stats?.totalStars],
    ['REPOS', data?.profile?.publicRepos]
  ];
  return stats
    .map(([label, value], i) => {
      const x = 36 + i * 102;
      return `<g class="stat" style="animation-delay: ${(1.6 + i * 0.12).toFixed(2)}s">
      <rect class="statBox" x="${x}" y="166" width="94" height="40" rx="6"/>
      <text class="mono mut" x="${x + 10}" y="181" font-size="8.5" letter-spacing="1">${label}</text>
      <text class="mono txt" x="${x + 10}" y="199" font-size="14" font-weight="700">${escapeXml(fmt(value))}</text>
    </g>`;
    })
    .join('\n  ');
}

function buildLanguageColumn(t, langs) {
  const segs = [];
  let cursor = BAR.x;
  let used = 0;
  for (const l of langs) {
    const pct = Math.max(0, Math.min(l.percent, 100 - used));
    const w = (pct / 100) * BAR.w;
    if (w <= 0) continue;
    segs.push({ x: Number(cursor.toFixed(1)), w: Number(w.toFixed(1)), color: l.color, name: l.name, percent: l.percent, i: segs.length });
    cursor += w;
    used += pct;
    if (used >= 100) break;
  }

  const segMarkup = segs
    .map(
      (s) =>
        `<rect class="seg" style="animation-delay: ${(0.9 + s.i * 0.12).toFixed(2)}s" x="${s.x}" y="${BAR.y}" width="${s.w}" height="${BAR.h}" fill="${s.color}"/>`
    )
    .join('\n    ');

  const legend = langs
    .map((l, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = col === 0 ? 484 : 654;
      const y = 120 + row * 26;
      const pctX = col === 0 ? 634 : 804;
      return `<g class="lgd" style="animation-delay: ${(1.2 + i * 0.08).toFixed(2)}s">
      <circle cx="${x + 4}" cy="${y - 4}" r="4" fill="${l.color}"/>
      <text class="sans txt" x="${x + 16}" y="${y}" font-size="11">${escapeXml(truncate(l.name, 14))}</text>
      <text class="mono mut" x="${pctX}" y="${y}" font-size="11" text-anchor="end">${l.percent}%</text>
    </g>`;
    })
    .join('\n  ');

  return `
  <g class="barWrap">
    <clipPath id="barClip"><rect x="${BAR.x}" y="${BAR.y}" width="${BAR.w}" height="${BAR.h}" rx="7"/></clipPath>
    <g clip-path="url(#barClip)">
    ${segMarkup}
    </g>
    <rect x="${BAR.x + 0.5}" y="${BAR.y + 0.5}" width="${BAR.w - 1}" height="${BAR.h - 1}" rx="6.5" fill="none" class="brd"/>
  </g>
  ${legend}
  <text class="mono mut" x="484" y="198" font-size="9">TOP ${langs.length} LANGUAGES / PUBLIC REPOS</text>`;
}

function generateTelemetrySVG(theme, data) {
  const t = getTheme(theme);
  const velocity = sanitizeVelocity(data?.velocity30d);
  const langs = sanitizeLanguages(data?.languages);
  const spark = buildSparkline(velocity);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <style>
    .bg { fill: ${t.bg}; }
    .hdr { fill: ${t.card}; }
    .brd { stroke: ${t.border}; }
    .panel { fill: ${t.card}; stroke: ${t.border}; }
    .statBox { fill: ${t.bg}; stroke: ${t.border}; }
    .axis { stroke: ${t.border}; opacity: 0.8; }
    .txt { fill: ${t.text}; }
    .mut { fill: ${t.muted}; }
    .acc { fill: ${t.accent}; }
    .mono { font-family: ${FONT_STACKS.mono}; }
    .sans { font-family: ${FONT_STACKS.sans}; }
    .spark { fill: none; stroke: ${t.accent}; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 100; stroke-dashoffset: 100; animation: dashReveal 1.8s ease-out 0.2s forwards; }
    .areaFill { opacity: 0; animation: fadeIn 1s ease-out 1.5s forwards; }
    .liveDot { animation: livePulse 1.6s ease-in-out infinite; }
    .liveHalo { animation: liveHalo 1.6s ease-in-out infinite; }
    .seg { transform-box: fill-box; transform-origin: left center; animation: segIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) both; }
    .stat { opacity: 0; animation: fadeIn 0.5s ease-out both; }
    .lgd { opacity: 0; animation: fadeIn 0.4s ease-out both; }
    .barWrap { opacity: 0; animation: fadeIn 0.4s ease-out 0.5s both; }
    @keyframes dashReveal { to { stroke-dashoffset: 0; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes livePulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
    @keyframes liveHalo { 0%, 100% { opacity: 0.28; } 50% { opacity: 0.06; } }
    @keyframes segIn { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  </style>
  <defs>
    <linearGradient id="velGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${t.accent}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${t.accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect class="bg" width="${W}" height="${H}"/>
  <rect class="hdr" x="0" y="0" width="${W}" height="${HEADER_H}"/>
  <line class="brd" x1="0" y1="${HEADER_H}" x2="${W}" y2="${HEADER_H}"/>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" fill="none" class="brd"/>
  <text class="mono" x="20" y="24" font-size="12.5"><tspan class="acc">//</tspan><tspan class="txt"> SYSTEM TELEMETRY</tspan></text>
  <rect x="744" y="10" width="76" height="20" rx="10" fill="none" stroke="${t.accent}" stroke-opacity="0.55"/>
  <text class="mono acc" x="782" y="24" font-size="10" text-anchor="middle">LIVE FEED</text>

  <rect class="panel" x="20" y="48" width="432" height="174" rx="10"/>
  <circle cx="26" cy="66.5" r="3" fill="${t.accent}"/>
  <text class="mono mut" x="36" y="70" font-size="9.5" letter-spacing="1">COMMIT VELOCITY / 30D</text>
  <path class="areaFill" d="${spark.area}" fill="url(#velGrad)"/>
  <path class="spark" d="${spark.line}" pathLength="100"/>
  <line class="axis" x1="32" y1="156" x2="436" y2="156"/>
  <circle class="liveHalo" cx="${spark.last[0]}" cy="${spark.last[1]}" r="8" fill="${t.accent}"/>
  <circle class="liveDot" cx="${spark.last[0]}" cy="${spark.last[1]}" r="3.5" fill="${t.accent}"/>
  ${buildStatStrip(data)}

  <rect class="panel" x="468" y="48" width="352" height="174" rx="10"/>
  <circle cx="486" cy="66.5" r="3" fill="${t.accent}"/>
  <text class="mono mut" x="496" y="70" font-size="9.5" letter-spacing="1">LANGUAGE BREAKDOWN</text>
  ${buildLanguageColumn(t, langs)}
</svg>`;
}

async function main() {
  const data = loadData();
  for (const theme of ['dark', 'light']) {
    const svg = generateTelemetrySVG(theme, data);
    if (!isSvgSafe(svg)) {
      console.error(`Error: generated ${theme} telemetry.svg contains forbidden content`);
      process.exit(1);
    }
    const outputPath = join(PROJECT_ROOT, 'dist', theme, 'telemetry.svg');
    writeFileSync(outputPath, svg);
    console.log(`Generated ${outputPath}: ${statSync(outputPath).size} bytes`);
  }
  console.log('Telemetry SVG generation complete');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
