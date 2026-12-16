#!/usr/bin/env node

/**
 * Unified SVG Build Orchestrator
 * Runs all Phase 2 + Phase 3 generators sequentially and exits non-zero
 * if any generator fails.
 */

import { spawnSync } from 'child_process';
import { join } from 'path';

const PROJECT_ROOT = process.cwd();

const GENERATORS = [
  'gen-hero.mjs',
  'gen-timeline.mjs',
  'gen-telemetry.mjs',
  'gen-stack.mjs',
  'gen-activity.mjs',
  'gen-projects.mjs'
];

let failed = false;

for (const gen of GENERATORS) {
  const scriptPath = join(PROJECT_ROOT, 'scripts', gen);
  console.log(`\n==> Running ${gen}`);
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: PROJECT_ROOT,
    stdio: 'inherit'
  });

  if (result.error) {
    console.error(`Error: failed to spawn ${gen}: ${result.error.message}`);
    failed = true;
    break;
  }

  if (result.status !== 0) {
    console.error(`Error: ${gen} exited with code ${result.status}`);
    failed = true;
    break;
  }
}

if (failed) {
  console.error('\nBuild FAILED: one or more SVG generators did not complete');
  process.exit(1);
}

console.log('\nAll SVG generators completed successfully');
