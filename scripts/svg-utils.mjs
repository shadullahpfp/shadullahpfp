#!/usr/bin/env node

/**
 * Core SVG Utilities for GitHub Camo-safe SVG generation
 * SHAD.AI brand system: Obsidian + Bone + Signal-Orange
 */

// System typography stacks only - NO external @import fonts
export const FONT_STACKS = {
  mono: "'JetBrains Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
  sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
};

/**
 * Strict XML entity escaping for &, <, >, ", '
 * @param {string} str - Input string to escape
 * @returns {string} Escaped string safe for XML/SVG
 */
export function escapeXml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Truncate string to max length to prevent SVG clipping/overflow
 * @param {string} str - Input string
 * @param {number} maxLen - Maximum length (default 100)
 * @returns {string} Truncated string
 */
export function truncate(str, maxLen = 100) {
  if (typeof str !== 'string') return '';
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen - 3) + '...';
}

/**
 * Theme resolver for the SHAD.AI dual-mode palette
 * @param {string} theme - 'dark' or 'light'
 * @returns {Object} Theme colors
 */
export function getTheme(theme = 'dark') {
  const themes = {
    dark: {
      name: 'dark',
      bg: "#0D0E10",
      card: "#141619",
      cardElevated: "#1B1E23",
      border: "#272A30",
      text: "#F4F3EE",
      muted: "#8E9299",
      accent: "#FF4D1C",
      accentSoft: "#FF744D",
      heatmap: ["#1B1E23", "#4D1E13", "#8C2E16", "#CC3D18", "#FF4D1C"]
    },
    light: {
      name: 'light',
      bg: "#FFFFFF",
      card: "#F7F6F2",
      cardElevated: "#EFECE4",
      border: "#E0DDD3",
      text: "#141414",
      muted: "#636569",
      accent: "#FA4616",
      accentSoft: "#FF6E45",
      heatmap: ["#ECEAE2", "#FFD2C2", "#FF9B7A", "#FF6B3D", "#FA4616"]
    }
  };
  return themes[theme] || themes.dark;
}

/**
 * Warm-contrasted language colors for language bars / dots
 * @param {string} theme - 'dark' or 'light'
 * @returns {string[]} Palette of 6 warm colors
 */
export function getLanguagePalette(theme = 'dark') {
  const palettes = {
    dark: ["#FF4D1C", "#F4F3EE", "#F59E0B", "#64748B", "#94A3B8", "#C2410C"],
    light: ["#FA4616", "#141414", "#F59E0B", "#64748B", "#94A3B8", "#C2410C"]
  };
  return palettes[theme] || palettes.dark;
}

/**
 * Check if SVG content is safe (no scripts, foreignObject, external URLs)
 * @param {string} svgContent - SVG markup
 * @returns {boolean} True if safe
 */
export function isSvgSafe(svgContent) {
  if (typeof svgContent !== 'string') return false;

  const forbidden = [
    '<script',
    'javascript:',
    '<foreignObject',
    '@import',
    'undefined',
    'NaN',
    'null'
  ];

  // Check for forbidden patterns, but allow xmlns namespace declaration
  const content = svgContent.toLowerCase();
  for (const pattern of forbidden) {
    if (content.includes(pattern)) {
      return false;
    }
  }

  // Check for external URLs (http:// or https://) but allow xmlns namespace
  const urlMatches = content.match(/https?:\/\//g);
  if (urlMatches) {
    // Check if all URLs are the allowed xmlns namespace
    const allowedXmlns = 'http://www.w3.org/2000/svg';
    for (const url of urlMatches) {
      const urlStart = content.indexOf(url);
      const context = content.substring(urlStart, urlStart + allowedXmlns.length + 20);
      if (!context.includes(allowedXmlns)) {
        return false;
      }
    }
  }

  return true;
}

export default {
  escapeXml,
  truncate,
  getTheme,
  getLanguagePalette,
  isSvgSafe,
  FONT_STACKS
};
