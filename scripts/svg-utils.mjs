#!/usr/bin/env node

/**
 * Core SVG Utilities for GitHub Camo-safe SVG generation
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
 * Theme resolver for dark and light palettes
 * @param {string} theme - 'dark' or 'light'
 * @returns {Object} Theme colors
 */
export function getTheme(theme = 'dark') {
  const themes = {
    dark: {
      bg: "#0d1117",
      card: "#11161d",
      border: "#242c37",
      text: "#f0f6fc",
      muted: "#8b949e",
      accent: "#39d353"
    },
    light: {
      bg: "#ffffff",
      card: "#f6f8fa",
      border: "#d0d7de",
      text: "#1f2328",
      muted: "#656d76",
      accent: "#1a7f37"
    }
  };
  return themes[theme] || themes.dark;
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
  isSvgSafe,
  FONT_STACKS
};