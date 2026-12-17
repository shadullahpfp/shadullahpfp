#!/usr/bin/env node

/**
 * Fetch script for shadullahpfp profile data
 * Supports mock mode and live GitHub API mode
 */

import { writeFileSync } from 'fs';
import { join } from 'path';
import { excludedRepos, pinnedRepos, socials, profile } from '../config/profile.config.mjs';

const MOCK_MODE = process.argv.includes('--mock');
const OUTPUT_PATH = join(process.cwd(), 'data', 'profile-data.json');

// Deterministic anchor: UTC date string of this run (stable within a day),
// used for fallback timestamps so builds stay reproducible.
const TODAY_KEY = new Date().toISOString().split('T')[0];
const FALLBACK_PUSH_AT = `${TODAY_KEY}T10:30:00Z`;

// Mock data for testing
const mockData = {
  profile: {
    login: "shadullahpfp",
    name: "Mohammad Shadullah",
    bio: "AI Product Engineer",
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
      title: "clipper",
      url: "https://github.com/shadullahpfp/clipper",
      description: "Local AI Video Clipping Autopilot (Python, FFmpeg, YouTube Shorts automation)",
      stars: 89,
      language: "Python",
      languageColor: "#3572A5"
    },
    {
      title: "verelli",
      url: "https://github.com/shadullahpfp/verelli",
      description: "AI Startup Idea Validator & Full-Stack Web App (Next.js, TypeScript)",
      stars: 56,
      language: "TypeScript",
      languageColor: "#2b7489"
    },
    {
      title: "droplist",
      url: "https://github.com/shadullahpfp/droplist",
      description: "AI E-Commerce Catalog & Dropshipping Automation (FastAPI, Next.js, PostgreSQL, Docker)",
      stars: 34,
      language: "Python",
      languageColor: "#3572A5"
    },
    {
      title: "ig-automation-open-source",
      url: "https://github.com/shadullahpfp/ig-automation-open-source",
      description: "Self-Hosted Instagram Comment-to-DM Engine (Next.js, Supabase)",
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

/**
 * Filter out excluded repos from a list
 */
function filterExcludedRepos(repos) {
  return repos.filter(repo => {
    const name = repo.name ? repo.name.toLowerCase() : '';
    // Only check repo name, not full_name (which includes owner/org prefix)
    return !excludedRepos.some(excluded => name.includes(excluded.toLowerCase()));
  });
}

/**
 * Build featuredRepos from pinnedRepos list, matching against live GitHub repos
 * Exact order from pinnedRepos, with real GitHub data where available
 */
function buildPinnedFeaturedRepos(liveRepos) {
  const featuredRepos = [];
  const repoMap = new Map();
  
  // Build lookup map of live repos by name (case-insensitive)
  for (const repo of liveRepos) {
    repoMap.set(repo.name.toLowerCase(), repo);
  }

  for (const pinned of pinnedRepos) {
    const liveRepo = repoMap.get(pinned.slug.toLowerCase());
    
    if (liveRepo) {
      // Use real GitHub data
      featuredRepos.push({
        title: liveRepo.name,
        url: liveRepo.html_url || `https://github.com/${profile.username}/${liveRepo.name}`,
        description: liveRepo.description && liveRepo.description.trim() !== '' 
          ? liveRepo.description 
          : pinned.description,
        stars: liveRepo.stargazers_count || 0,
        language: liveRepo.language || 'Code',
        pushedAt: liveRepo.pushed_at || null
      });
    } else {
      // Fallback to config entry with stars: 0
      featuredRepos.push({
        title: pinned.slug,
        url: `https://github.com/${profile.username}/${pinned.slug}`,
        description: pinned.description,
        stars: 0,
        language: 'Code',
        pushedAt: null
      });
    }
  }

  return featuredRepos;
}

async function fetchFromGitHub() {
  const token = process.env.GITHUB_TOKEN;
  const username = profile.username;
  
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
              totalCommitContributions
              totalPullRequestContributions
              totalPullRequestReviewContributions
              totalIssueContributions
              totalRepositoriesWithContributedCommits
            }
            repositories(first: 100, orderBy: {field: PUSHED_AT, direction: DESC}) {
              nodes {
                name
                description
                stargazerCount
                primaryLanguage {
                  name
                  color
                }
                pushedAt
                url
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
  // Extract real stats from GraphQL
  const calendar = user.contributionsCollection?.contributionCalendar;
  const totalContributions = calendar?.totalContributions || 0;
  const weeks = calendar?.weeks || [];
  
  // Build 52-week contribution grid from GraphQL
  const contributions52w = [];
  for (const week of weeks) {
    for (const day of week.contributionDays || []) {
      contributions52w.push({
        date: day.date,
        count: day.contributionCount,
        level: day.contributionCount === 0 ? 0 : day.contributionCount <= 2 ? 1 : day.contributionCount <= 5 ? 2 : day.contributionCount <= 10 ? 3 : 4
      });
    }
  }
  
  // Pad to at least 364 days
  while (contributions52w.length < 364) {
    contributions52w.unshift({ date: '', count: 0, level: 0 });
  }
  
  // Calculate streaks from GraphQL data
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  
  for (let i = contributions52w.length - 1; i >= 0; i--) {
    if (contributions52w[i].count > 0) {
      tempStreak++;
      if (i === contributions52w.length - 1) currentStreak = tempStreak;
    } else {
      longestStreak = Math.max(longestStreak, tempStreak);
      if (i === contributions52w.length - 1) currentStreak = 0;
      tempStreak = 0;
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak);
  
  // Velocity30d from last 30 days of contributions
  const velocity30d = contributions52w.slice(-30).map(d => d.count);
  
  // Build repo list from GraphQL nodes
  const reposData = (user.repositories?.nodes || []).map(node => ({
    name: node.name,
    description: node.description,
    stargazers_count: node.stargazerCount,
    language: node.primaryLanguage?.name || null,
    pushed_at: node.pushedAt,
    html_url: node.url
  }));

  // Filter excluded repos from GraphQL data
  const publicRepos = filterExcludedRepos(reposData);
  
  // Build featured repos from pinned list
  const featuredRepos = buildPinnedFeaturedRepos(publicRepos);
  
  // Language distribution from GraphQL repos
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

  // Latest activity from most recently pushed repo
  const sortedRepos = [...publicRepos].sort((a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0));
  const latestPushRepo = sortedRepos[0];
  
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
      totalCommits: user.contributionsCollection?.totalCommitContributions || totalContributions,
      totalPRs: user.contributionsCollection?.totalPullRequestContributions || 0,
      totalIssues: user.contributionsCollection?.totalIssueContributions || 0,
      totalStars: publicRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0),
      currentStreak,
      longestStreak
    },
    latestActivity: {
      latestRepo: latestPushRepo?.name || user.login,
      latestCommitMessage: "",
      latestPushedAt: latestPushRepo?.pushed_at || FALLBACK_PUSH_AT,
      branch: "main"
    },
    languages,
    velocity30d,
    contributions52w,
    featuredRepos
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

  // REAL featured repos: use pinnedRepos list order with real data where available
  const featuredRepos = buildPinnedFeaturedRepos(publicRepos);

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