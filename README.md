<div align="center">

# Mohammad Shadullah

`Full-Stack, AI & Cyber Security Engineer` &nbsp;•&nbsp; Delhi, India

**Full-Stack & AI-Native Systems Engineer** — shipping production web apps,
AI automation pipelines, and security-hardened tooling. Building fast,
resilient software at the intersection of product and infrastructure.

[![Profile](https://img.shields.io/badge/focus-full--stack_%2B_AI_%2B_security-39d353?style=flat-square)](https://github.com/shadullahpfp)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/hero.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/hero.svg" />
  <img alt="Hero" src="./dist/dark/hero.svg" width="840" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/timeline.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/timeline.svg" />
  <img alt="Git Timeline" src="./dist/dark/timeline.svg" width="840" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/telemetry.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/telemetry.svg" />
  <img alt="System Telemetry" src="./dist/dark/telemetry.svg" width="840" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/stack.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/stack.svg" />
  <img alt="Core Engineering Stack" src="./dist/dark/stack.svg" width="840" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/activity.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/light/activity.svg" />
  <img alt="52-Week Contribution Wave" src="./dist/dark/activity.svg" width="840" />
</picture>

## Featured Projects

Click any card to open the repository:

<table align="center" border="0" cellpadding="0" cellspacing="0" style="max-width: 840px;">
  <tr>
    <td align="center">
      <a href="https://github.com/shadullahpfp/local-clipper">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/project-1.svg" />
          <source media="(prefers-color-scheme: light)" srcset="./dist/light/project-1.svg" />
          <img alt="local-clipper" src="./dist/dark/project-1.svg" width="412" />
        </picture>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/shadullahpfp/instagram-auto-dm">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/project-2.svg" />
          <source media="(prefers-color-scheme: light)" srcset="./dist/light/project-2.svg" />
          <img alt="instagram-auto-dm" src="./dist/dark/project-2.svg" width="412" />
        </picture>
      </a>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://github.com/shadullahpfp/droplist">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/project-3.svg" />
          <source media="(prefers-color-scheme: light)" srcset="./dist/light/project-3.svg" />
          <img alt="droplist" src="./dist/dark/project-3.svg" width="412" />
        </picture>
      </a>
    </td>
    <td align="center">
      <a href="https://github.com/shadullahpfp/verelli">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./dist/dark/project-4.svg" />
          <source media="(prefers-color-scheme: light)" srcset="./dist/light/project-4.svg" />
          <img alt="verelli" src="./dist/dark/project-4.svg" width="412" />
        </picture>
      </a>
    </td>
  </tr>
</table>

---

<div align="center">

![Status](https://img.shields.io/badge/status-active_building-39d353?style=flat-square)
![Platform](https://img.shields.io/badge/runtime-node_18_%2B-24292f?style=flat-square)

</div>

function buildSocialStrip() {
  const entries = [];
  if (isValidUrl(socials?.github)) {
    entries.push(`[GitHub](${socials.github})`);
  } else if (profile?.username) {
    entries.push(`[GitHub](https://github.com/${profile.username})`);
  }
  if (isValidUrl(socials?.leetcode)) entries.push(`[LeetCode](${socials.leetcode})`);
  if (isValidUrl(socials?.portfolio)) entries.push(`[Portfolio](${socials.portfolio})`);
  if (isValidUrl(socials?.linkedin)) entries.push(`[LinkedIn](${socials.linkedin})`);
  if (isValidUrl(socials?.x)) entries.push(`[X](${socials.x})`);

  if (entries.length === 0) return '';
  return `## Connect

${entries.join(' &nbsp;•&nbsp; ')}
`;
}