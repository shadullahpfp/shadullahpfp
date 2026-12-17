/**
 * SHAD.AI Profile Configuration
 * Mohammad Shadullah - AI Product Engineer
 * Brand system: Obsidian + Bone + Signal-Orange
 */

export const profile = {
  username: "shadullahpfp",
  displayName: "Mohammad Shadullah",
  brandMark: "SHAD.AI",
  role: "AI Product Engineer",
  tagline: "Shipping AI-native products, agentic workflows & full-stack systems.",
  location: "DELHI, IN"
};

export const theme = {
  dark: {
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

// Warm-contrasted language palette for telemetry bars & project language dots
export const languagePalette = {
  dark: ["#FF4D1C", "#F4F3EE", "#F59E0B", "#64748B", "#94A3B8", "#C2410C"],
  light: ["#FA4616", "#141414", "#F59E0B", "#64748B", "#94A3B8", "#C2410C"]
};

export const techStack = [
  "Python",
  "TypeScript",
  "Next.js",
  "FastAPI",
  "React",
  "LLM Agents",
  "MCP",
  "PostgreSQL",
  "Supabase",
  "Docker",
  "FFmpeg",
  "Node.js",
  "Tailwind",
  "Git"
];

// Strict denylist - repos to exclude from featured projects (zero legacy projects)
export const excludedRepos = ["shadullahpfp", "secureorbit", "belzo", "belzo-app", "signaldesk-ai", "team-task-manager"];

// Explicit ordered pinned repositories for featured projects (exactly 4)
export const pinnedRepos = [
  {
    slug: "clipper",
    description: "Local AI Video Clipping Autopilot (Python, FFmpeg, YouTube Shorts automation)"
  },
  {
    slug: "verelli",
    description: "AI Startup Idea Validator & Full-Stack Web App (Next.js, TypeScript)"
  },
  {
    slug: "droplist",
    description: "AI E-Commerce Catalog & Dropshipping Automation (FastAPI, Next.js, PostgreSQL)"
  },
  {
    slug: "ig-automation-open-source",
    description: "Self-Hosted Instagram Comment-to-DM Engine (Next.js, Supabase)"
  }
];

export const milestones = [
  { tag: "2026", title: "AI Product Engineer", subtitle: "Shipping AI-native products & agentic workflows" },
  { tag: "2026", title: "Agentic Media & Video Engines", subtitle: "Automated clipping, Remotion & Hyperframes pipelines" },
  { tag: "2026", title: "Open-Source AI Automation", subtitle: "local-clipper & self-hosted IG Auto-DM engine" },
  { tag: "2026", title: "Python Backend Internship", subtitle: "REST APIs with FastAPI, SQLAlchemy & PostgreSQL" },
  { tag: "2026", title: "B.Tech CSE (Cyber Security)", subtitle: "PSIT Kanpur · Systems & Full-Stack Foundation" }
];

export const socials = {
  github: "https://github.com/shadullahpfp",
  instagram: "https://www.instagram.com/shad.ai_/",
  youtube: "https://www.youtube.com/@shad.ai-1",
  leetcode: "https://leetcode.com/u/Shadullah_26/"
};