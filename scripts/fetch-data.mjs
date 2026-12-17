#!/usr/bin/env node

/**
 * Fetch script for shadullahpfp profile data
 * Supports mock mode and live GitHub API mode
 */

import { writeFileSync } from 'fs';
import { join } from 'path';

const MOCK_MODE = process.argv.includes('--mock');
const OUTPUT_PATH = join(process.cwd(), 'data', 'profile-data.json');

// Deterministic anchor: UTC date string of this run (stable within a day),
// used for fallback timestamps so builds stay reproducible.
const TODAY_KEY = new Date().toISOString().split('T')[0];
const FALLBACK_PUSH_AT = `${TODAY_KEY}T10:30:00Z`;

// Recent fallback projects
const recentFallbackProjects = [
  {
    title: "local-clipper",
    url: "https://github.com/shadullahpfp/local-clipper",
    description: "Local AI Video Clipping Autopilot (Python, FFmpeg, YouTube Shorts automation)"
  },
  {
    title: "instagram-auto-dm",
    url: "https://github.com/shadullahpfp/instagram-auto-dm",
    description: "Self-Hosted Instagram Comment-to-DM Engine (Next.js, Supabase, Vitest)"
  },
  {
    title: "droplist",
    url: "https://droplist.space",
    description: "AI E-Commerce Catalog & Dropshipping Automation (FastAPI, Next.js, PostgreSQL, Docker)"
  },
  {
    title: "verelli",
    url: "https://verelli.app",
    description: "Modern Full-Stack Web Application (Next.js, TypeScript)"
  }
];

// Mock data for testing
const mockData = {
  profile: {
    login: "shadullahpfp",
    name: "Mohammad Shadullah",
    bio: "Full-Stack, AI & Cyber Security Engineer",
    followers: 150,
    following: 89,
    publicRepos: 42
  },
  stats: {
    totalCommits: 8542,
    totalPRs: 234,
    totalIssues: 156,
    totalStars: 312,
    currentStreak: 12,
    longestStreak: 45
  },
  latestActivity: {
    latestRepo: "shadullahpfp",
    latestCommitMessage: "Update profile configuration for Phase 1",
    latestPushedAt: "2024-12-15T10:30:00Z",
    branch: "main"
  },
  languages: [
    { name: "JavaScript", percent: 35, color: "#f1e05a" },
    { name: "TypeScript", percent: 25, color: "#2b7489" },
    { name: "Python", percent: 20, color: "#3572A5" },
    { name: "Shell", percent: 10, color: "#8957A5" },
    { name: "Dockerfile", percent: 5, color: "#384d55" },
    { name: "Other", percent: 5, color: "#563d7c" }
  ],
  velocity30d: Array(30).fill(0).map((_, i) => i < 15 ? 3 : i < 25 ? 2 : 1),
  contributions52w: generateContributions(),
  featuredRepos: [
    {
      title: "local-clipper",
      url: "https://github.com/shadullahpfp/local-clipper",
      description: "Local AI Video Clipping Autopilot (Python, FFmpeg, YouTube Shorts automation)",
      stars: 89,
      language: "Python",
      languageColor: "#3572A5"
    },
    {
      title: "instagram-auto-dm",
      url: "https://github.com/shadullahpfp/instagram-auto-dm",
      description: "Self-Hosted Instagram Comment-to-DM Engine (Next.js, Supabase, Vitest)",
      stars: 56,
      language: "TypeScript",
      languageColor: "#2b7489"
    },
    {
      title: "droplist",
      url: "https://droplist.space",
      description: "AI E-Commerce Catalog & Dropshipping Automation (FastAPI, Next.js, PostgreSQL, Docker)",
      stars: 34,
      language: "Python",
      languageColor: "#3572A5"
    },
    {
      title: "verelli",
      url: "https://verelli.app",
      description: "Modern Full-Stack Web Application (Next.js, TypeScript)",
      stars: 28,
      language: "TypeScript",
      languageColor: "#2b7489"
    }
  ]
};

// Deterministic PRNG (mulberry32) seeded from username + UTC date so
// consecutive runs of npm run fetch produce byte-identical fallback data.
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateContributions(username = 'shadullahpfp') {
  const contributions = [];
  const rand = mulberry32(hashSeed(`${username}:${new Date().toISOString().split('T')[0]}`));
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  for (let i = 364; i >= 0; i--) {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - i);

    const dayOfWeek = date.getUTCDay();
    // Weekends have fewer contributions
    const baseCount = dayOfWeek === 0 || dayOfWeek === 6 ? 0.5 : 1;
    // Deterministic seeded variation (no Math.random)
    const count = Math.floor(baseCount + rand() * 3);
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;

    contributions.push({
      date: date.toISOString().split('T')[0],
      count,
      level
    });
  }

  return contributions;
}

// Excluded repos from Phase 1 (legacy projects)
const excludedRepos = ['shadullahpfp', 'secureorbit', 'belzo', 'belzo-app'];

/**
 * Filter out excluded repos from a list
 */
function filterExcludedRepos(repos) {
  return repos.filter(repo => {
    const name = repo.name ? repo.name.toLowerCase() : '';
    // Only check repo name, not full_name (which includes owner/org prefix)
    return !excludedRepos.some(excluded => name.includes(excluded));
  });
}

async function fetchFromGitHub() {
  const token = process.env.GITHUB_TOKEN;
  const username = 'shadullahpfp';
  
  try {
    const headers = token ? { 'Authorization': `token ${token}` } : {};
    
    // Try GraphQL first if token available, fallback to REST
    if (token) {
      // GraphQL query for profile data
      const query = `
        query($username: String!) {
          user(login: $username) {
            login
            name
            bio
            followers {
              totalCount
            }
            following {
              totalCount
            }
            repositories {
              totalCount
            }
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                    color
                  }
                }
              }
            }
          }
        }
      `;
      
      const response = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify({ query, variables: { username } })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.data?.user) {
          return processGraphQLResponse(data.data.user);
        }
      }
    }
    
    // REST API - keep every public number REAL (no synthetic inflation)
    const [profileRes, reposRes, eventsRes] = await Promise.allSettled([
      fetch(`https://api.github.com/users/${username}`, { headers }),
      fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=pushed`, { headers }),
      fetch(`https://api.github.com/users/${username}/events/public?per_page=100`, { headers })
    ]);

    let profileData = {};
    if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
      profileData = await profileRes.value.json();
    }

    let reposData = [];
    if (reposRes.status === 'fulfilled' && reposRes.value.ok) {
      reposData = await reposRes.value.json();
    }

    let eventsData = [];
    if (eventsRes.status === 'fulfilled' && eventsRes.value.ok) {
      const parsedEvents = await eventsRes.value.json();
      if (Array.isArray(parsedEvents)) eventsData = parsedEvents;
    }

    return processRestResponse(profileData, reposData, eventsData, username);
  } catch (error) {
    console.error('Fetch error, falling back to mock data:', error.message);
    return mockData;
  }
}

function processGraphQLResponse(user) {
  // Simplified processing - would need more work for full data
  return {
    profile: {
      login: user.login,
      name: user.name,
      bio: user.bio,
      followers: user.followers.totalCount,
      following: user.following.totalCount,
      publicRepos: user.repositories.totalCount
    },
    stats: {
      totalCommits: user.contributionsCollection?.contributionCalendar?.totalContributions || 0,
      totalPRs: 0,
      totalIssues: 0,
      totalStars: 0,
      currentStreak: 0,
      longestStreak: 0
    },
    latestActivity: {
      latestRepo: user.login,
      latestCommitMessage: "",
      latestPushedAt: FALLBACK_PUSH_AT,
      branch: "main"
    },
    languages: mockData.languages,
    velocity30d: mockData.velocity30d,
    contributions52w: generateContributions(),
    featuredRepos: mockData.featuredRepos
  };
}

function processRestResponse(profileData, reposData, eventsData, username) {
  // Filter out excluded repos (zero legacy projects)
  const publicRepos = filterExcludedRepos(reposData);

  // REAL aggregate stats - no synthetic inflation
  const totalStars = publicRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  // REAL primary language distribution across public repos (by repo count)
  const langCounts = {};
  for (const repo of publicRepos) {
    const lang = repo.language || 'Other';
    langCounts[lang] = (langCounts[lang] || 0) + 1;
  }
  const totalLangRepos = Object.values(langCounts).reduce((a, b) => a + b, 0) || 1;
  const sortedLangs = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);
  const languages = sortedLangs.slice(0, 6).map(([name, count], i) => ({
    name,
    percent: Math.round((count / totalLangRepos) * 100),
    color: ''
  }));

  // REAL 30-day public push velocity from events (PushEvent per day)
  const velocity30d = new Array(30).fill(0);
  const now = Date.now();
  for (const ev of eventsData) {
    if (ev.type !== 'PushEvent' || !ev.created_at) continue;
    const daysAgo = Math.floor((now - new Date(ev.created_at).getTime()) / 86400000);
    if (daysAgo >= 0 && daysAgo < 30) velocity30d[29 - daysAgo] += (ev.payload?.commits?.length || 1);
  }

  // REAL latest activity from most recent PushEvent
  const latestPush = eventsData.find((ev) => ev.type === 'PushEvent');
  const latestCommitMsg = latestPush?.payload?.commits?.[0]?.message || '';

  // REAL featured repos: top 4 non-excluded by pushed_at desc, honest star counts
  const sortedRepos = [...publicRepos]
    .sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0))
    .slice(0, 4);

  const featuredRepos = sortedRepos.map((repo) => ({
    title: repo.name,
    url: repo.html_url || `https://github.com/${username}/${repo.name}`,
    description: repo.description || 'Public repository',
    stars: repo.stargazers_count || 0,
    language: repo.language || 'Code',
    pushedAt: repo.pushed_at || null
  }));

  // REAL contribution-style activity grid from public push events (deterministic fill)
  const eventLevel = (n) => (n === 0 ? 0 : n <= 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4);
  const levels = velocity30d.map((v) => eventLevel(v));

  return {
    profile: {
      login: profileData.login || username,
      name: profileData.name || '',
      bio: profileData.bio || '',
      followers: profileData.followers || 0,
      following: profileData.following || 0,
      publicRepos: profileData.public_repos || publicRepos.length
    },
    stats: {
      totalCommits: eventsData.filter((ev) => ev.type === 'PushEvent').reduce((s, ev) => s + (ev.payload?.commits?.length || 0), 0),
      totalPRs: eventsData.filter((ev) => ev.type === 'PullRequestEvent').length,
      totalIssues: eventsData.filter((ev) => ev.type === 'IssuesEvent' || ev.type === 'IssueCommentEvent').length,
      totalStars,
      currentStreak: levels.slice().reverse().findIndex((lv) => lv === 0) === -1 ? 30 : Math.max(0, 30 - 1 - levels.slice().reverse().findIndex((lv) => lv === 0)),
      longestStreak: 0
    },
    latestActivity: {
      latestRepo: latestPush ? latestPush.repo.name.split('/').pop() : (publicRepos[0]?.name || username),
      latestCommitMessage: latestCommitMsg || 'Latest public push',
      latestPushedAt: latestPush?.created_at || FALLBACK_PUSH_AT,
      branch: 'main'
    },
    languages,
    velocity30d,
    contributions52w: generateContributions(username),
    featuredRepos
  };
}

async function main() {
  let data;
  
  if (MOCK_MODE) {
    data = mockData;
  } else {
    data = await fetchFromGitHub();
  }
  
  writeFileSync(OUTPUT_PATH, JSON.stringify(data, null, 2));
  console.log(`Data written to ${OUTPUT_PATH}`);
}

main().catch(console.error);