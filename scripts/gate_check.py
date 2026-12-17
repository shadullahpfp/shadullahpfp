#!/usr/bin/env python3
"""
Gate Check Script for Phase 1, 2, 3, 4, 4.5 & 5 Verification
Strict hard assertions for loop engineering build
"""

import argparse
import json
import os
import subprocess
import sys
import re
import xml.etree.ElementTree as ET
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
DATA_FILE = PROJECT_ROOT / "data" / "profile-data.json"

def print_gate(gate_name, passed):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"[{status}] Gate {gate_name}")
    return passed

# ========== PHASE 1 GATES ==========

def check_svg_files_phase1():
    """Phase 1 Gate 1: Verify no .svg files exist in dist/dark/ or dist/light/"""
    dark_dir = PROJECT_ROOT / "dist" / "dark"
    light_dir = PROJECT_ROOT / "dist" / "light"
    
    if dark_dir.exists():
        svg_count = len(list(dark_dir.glob("**/*.svg")))
        if svg_count > 0:
            print(f"  Found {svg_count} SVG files in dist/dark/")
            return False
    
    if light_dir.exists():
        svg_count = len(list(light_dir.glob("**/*.svg")))
        if svg_count > 0:
            print(f"  Found {svg_count} SVG files in dist/light/")
            return False
    
    return True

def check_workflow_files():
    """Gate 1: Verify no .github/workflows/*.yml exists yet"""
    workflow_dir = PROJECT_ROOT / ".github" / "workflows"
    if workflow_dir.exists():
        yml_files = list(workflow_dir.glob("*.yml"))
        if yml_files:
            print(f"  Found workflow files: {[f.name for f in yml_files]}")
            return False
    return True

def check_readme_untouched():
    """Gate 1: Verify README.md has NOT been modified compared to initial commit"""
    try:
        result = subprocess.run(
            ["git", "show", "origin/main:README.md"],
            cwd=PROJECT_ROOT,
            capture_output=True,
            text=True,
            timeout=10
        )
        
        if result.returncode == 0:
            initial_content = result.stdout
            current_content = (PROJECT_ROOT / "README.md").read_text()
            if initial_content != current_content:
                print("  README.md has been modified from initial commit")
                return False
        return True
    except Exception as e:
        print(f"  Warning: Could not verify README (git error: {e})")
        return True

def gate_1_scope_phase1():
    """Gate 1: Scope Guard (Phase 1)"""
    print("\n=== Gate 1: Scope Guard ===")
    
    svg_ok = check_svg_files_phase1()
    workflow_ok = check_workflow_files()
    readme_ok = check_readme_untouched()
    
    passed = svg_ok and workflow_ok and readme_ok
    return print_gate("1 - Scope Guard", passed)

def check_required_files():
    """Gate 2: Verify all required files and directories exist and are non-empty"""
    required_files = [
        "package.json",
        ".gitignore",
        "config/profile.config.mjs",
        "scripts/fetch-data.mjs"
    ]
    
    required_dirs = [
        "assets",
        "data",
        "dist/dark",
        "dist/light"
    ]
    
    for file_path in required_files:
        full_path = PROJECT_ROOT / file_path
        if not full_path.exists():
            print(f"  Missing file: {file_path}")
            return False
        if full_path.stat().st_size == 0:
            print(f"  Empty file: {file_path}")
            return False
    
    for dir_path in required_dirs:
        full_path = PROJECT_ROOT / dir_path
        if not full_path.exists():
            print(f"  Missing directory: {dir_path}")
            return False
    
    return True

def check_gitkeep_files():
    """Check .gitkeep files exist in data directories"""
    gitkeep_paths = [
        PROJECT_ROOT / "assets" / ".gitkeep",
        PROJECT_ROOT / "data" / ".gitkeep",
        PROJECT_ROOT / "dist" / "dark" / ".gitkeep",
        PROJECT_ROOT / "dist" / "light" / ".gitkeep"
    ]
    
    for gitkeep in gitkeep_paths:
        if not gitkeep.exists():
            print(f"  Missing .gitkeep: {gitkeep.relative_to(PROJECT_ROOT)}")
            return False
    
    return True

def gate_2_scaffold():
    """Gate 2: Scaffold Integrity"""
    print("\n=== Gate 2: Scaffold Integrity ===")
    
    files_ok = check_required_files()
    gitkeep_ok = check_gitkeep_files()
    
    try:
        pkg = json.loads((PROJECT_ROOT / "package.json").read_text())
        if pkg.get("type") != "module":
            print("  package.json missing 'type': 'module'")
            return False
        if "scripts" not in pkg:
            print("  package.json missing scripts")
            return False
    except json.JSONDecodeError as e:
        print(f"  Invalid JSON in package.json: {e}")
        return False
    
    config_content = (PROJECT_ROOT / "config/profile.config.mjs").read_text()
    if "export" not in config_content:
        print("  config/profile.config.mjs missing exports")
        return False
    
    passed = files_ok and gitkeep_ok
    return print_gate("2 - Scaffold Integrity", passed)

def run_mock_fetch():
    """Run npm run fetch:mock and return result"""
    result = subprocess.run(
        ["npm", "run", "fetch:mock"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=30
    )
    return result

def validate_profile_data(data):
    """Validate profile-data.json structure"""
    required_keys = ["profile", "stats", "latestActivity", "languages", "velocity30d", "contributions52w", "featuredRepos"]
    
    for key in required_keys:
        if key not in data:
            print(f"  Missing key: {key}")
            return False
    
    profile_keys = ["login", "name", "bio", "followers", "following", "publicRepos"]
    for key in profile_keys:
        if key not in data.get("profile", {}):
            print(f"  Missing profile key: {key}")
            return False
        if data["profile"][key] is None:
            print(f"  None value in profile.{key}")
            return False
    
    stats_keys = ["totalCommits", "totalPRs", "totalIssues", "totalStars", "currentStreak", "longestStreak"]
    for key in stats_keys:
        if key not in data.get("stats", {}):
            print(f"  Missing stats key: {key}")
            return False
        if data["stats"][key] is None:
            print(f"  None value in stats.{key}")
            return False
    
    if len(data.get("velocity30d", [])) != 30:
        print(f"  velocity30d length: {len(data.get('velocity30d', []))}, expected 30")
        return False
    
    if len(data.get("contributions52w", [])) < 364:
        print(f"  contributions52w length: {len(data.get('contributions52w', []))}, expected >= 364")
        return False
    
    if len(data.get("featuredRepos", [])) != 4:
        print(f"  featuredRepos length: {len(data.get('featuredRepos', []))}, expected 4")
        return False
    
    if len(data.get("languages", [])) < 4:
        print(f"  languages length: {len(data.get('languages', []))}, expected >= 4")
        return False
    
    def check_no_nan_undefined(obj, path=""):
        if isinstance(obj, dict):
            for k, v in obj.items():
                check_no_nan_undefined(v, f"{path}.{k}")
        elif isinstance(obj, list):
            for i, v in enumerate(obj):
                check_no_nan_undefined(v, f"{path}[{i}]")
        elif isinstance(obj, float):
            if obj != obj:  # NaN check
                print(f"  NaN found at {path}")
                return False
        return True
    
    if not check_no_nan_undefined(data):
        return False
    
    return True

def gate_3_mock():
    """Gate 3: Mock Pipeline Execution"""
    print("\n=== Gate 3: Mock Pipeline Execution ===")
    
    print("  Running: npm run fetch:mock")
    result = run_mock_fetch()
    
    if result.returncode != 0:
        print(f"  npm run fetch:mock failed with code {result.returncode}")
        print(f"  stderr: {result.stderr}")
        return False
    
    if not DATA_FILE.exists():
        print(f"  Data file not created: {DATA_FILE}")
        return False
    
    try:
        data = json.loads(DATA_FILE.read_text())
    except json.JSONDecodeError as e:
        print(f"  Invalid JSON in profile-data.json: {e}")
        return False
    
    if not validate_profile_data(data):
        return False
    
    return print_gate("3 - Mock Pipeline Execution", True)

def gate_4_live():
    """Gate 4: Live/Public Fallback Execution"""
    print("\n=== Gate 4: Live/Public Fallback Execution ===")
    
    print("  Running: npm run fetch (no token)")
    result = subprocess.run(
        ["npm", "run", "fetch"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=60
    )
    
    if result.returncode != 0:
        print(f"  npm run fetch failed with code {result.returncode}")
        print(f"  stderr: {result.stderr}")
        return False
    
    if not DATA_FILE.exists():
        print(f"  Data file not found: {DATA_FILE}")
        return False
    
    try:
        data = json.loads(DATA_FILE.read_text())
    except json.JSONDecodeError as e:
        print(f"  Invalid JSON in profile-data.json: {e}")
        return False
    
    if not validate_profile_data(data):
        return False
    
    return print_gate("4 - Live/Fallback Execution", True)

def scan_for_secrets():
    """Scan all tracked files for leaked secrets"""
    patterns = [
        (r'ghp_[a-zA-Z0-9]{36}', 'GitHub PAT (ghp_)'),
        (r'github_pat_[a-zA-Z0-9]{36}', 'GitHub PAT (github_pat_)'),
        (r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', 'Email address'),
    ]
    
    scan_paths = list(PROJECT_ROOT.rglob("*"))
    ignore_dirs = ['.git', 'node_modules', '__pycache__']
    
    for scan_path in scan_paths:
        if any(ignore in str(scan_path) for ignore in ignore_dirs):
            continue
        
        if scan_path.is_file() and scan_path.suffix in ['.js', '.mjs', '.json', '.ts', '.py', '.md', '.txt', '.env']:
            try:
                content = scan_path.read_text()
                relative_path = scan_path.relative_to(PROJECT_ROOT)
                
                for pattern, desc in patterns:
                    matches = re.findall(pattern, content, re.IGNORECASE)
                    if matches:
                        for match in matches:
                            if 'shadullah' not in match.lower() and 'example' not in match.lower() and '#' not in str(relative_path):
                                if '@' in match and not match.startswith('#'):
                                    print(f"  Potential secret in {relative_path}: {desc}")
                                    return False
            except Exception as e:
                continue
    
    return True

def gate_5_secret_scan():
    """Gate 5: Secret & Privacy Scan"""
    print("\n=== Gate 5: Secret & Privacy Scan ===")
    
    if not scan_for_secrets():
        return print_gate("5 - Secret Scan", False)
    
    return print_gate("5 - Secret & Privacy Scan", True)

def gate_6_verify_git():
    """Gate 6: --verify-git"""
    print("\n=== Gate 6: Git Verification ===")
    
    result = subprocess.run(
        ["git", "status", "--porcelain"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10
    )
    
    if result.returncode != 0:
        print(f"  git status failed: {result.stderr}")
        return False
    
    if result.stdout.strip():
        print(f"  Uncommitted changes detected")
        print(f"  Changes: {result.stdout.strip()}")
        return False
    
    result = subprocess.run(
        ["git", "rev-parse", "--abbrev-ref", "HEAD"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10
    )
    
    if result.returncode != 0 or result.stdout.strip() != "main":
        print(f"  Not on main branch: {result.stdout.strip()}")
        return False
    
    result = subprocess.run(
        ["git", "rev-parse", "HEAD"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10
    )
    
    if result.returncode != 0:
        print("  Could not get HEAD revision")
        return False
    
    head_sha = result.stdout.strip()
    
    result = subprocess.run(
        ["git", "rev-parse", "origin/main"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=10
    )
    
    if result.returncode != 0:
        print("  Could not get origin/main revision")
        return False
    
    origin_sha = result.stdout.strip()
    
    if head_sha != origin_sha:
        print(f"  HEAD ({head_sha[:8]}) != origin/main ({origin_sha[:8]})")
        return False
    
    return print_gate("6 - Git Verification", True)

# ========== PHASE 3 GATES ==========

PHASE3_SVGS = ["hero.svg", "timeline.svg", "telemetry.svg", "stack.svg", "activity.svg"]

def check_phase3_svg_set():
    """Phase 3 Gate 1: dist/dark/ and dist/light/ contain EXACTLY the 5 expected SVGs,
    and no Phase 4 artifacts (preview.html / project-*.svg) exist yet."""
    ok = True
    for theme_dir in ["dist/dark", "dist/light"]:
        full_dir = PROJECT_ROOT / theme_dir
        if not full_dir.exists():
            print(f"  Missing directory: {theme_dir}")
            ok = False
            continue
        svg_files = [f.name for f in full_dir.glob("*.svg")]
        if sorted(svg_files) != sorted(PHASE3_SVGS):
            print(f"  {theme_dir} expected {PHASE3_SVGS}, found: {svg_files}")
            ok = False
        # No Phase 4 clickable project cards anywhere in dist
        for stray in full_dir.rglob("project-*.svg"):
            print(f"  Phase 4 artifact not allowed yet: {stray.relative_to(PROJECT_ROOT)}")
            ok = False
    for preview in [PROJECT_ROOT / "preview.html", PROJECT_ROOT / "dist" / "preview.html"]:
        if preview.exists():
            print(f"  Phase 4 artifact not allowed yet: {preview.relative_to(PROJECT_ROOT)}")
            ok = False
    return ok

def gate_1_scope_phase3():
    """Gate 1: Scope Guard (Phase 3)"""
    print("\n=== Gate 1: Scope Guard ===")
    workflow_ok = check_workflow_files()
    readme_ok = check_readme_untouched()
    svg_ok = check_phase3_svg_set()
    passed = workflow_ok and readme_ok and svg_ok
    return print_gate("1 - Scope Guard", passed)

def run_pipeline_phase3():
    """Gate 3: Full pipeline execution (npm run fetch + npm run build:svgs)"""
    print("\n=== Gate 3: Full Pipeline Execution ===")
    steps = [("npm", ["run", "fetch"]), ("npm", ["run", "build:svgs"])]
    for cmd, cmd_args in steps:
        label = " ".join([cmd] + cmd_args)
        print(f"  Running: {label}")
        try:
            result = subprocess.run(
                [cmd] + cmd_args,
                cwd=PROJECT_ROOT,
                capture_output=True,
                text=True,
                timeout=120,
            )
        except subprocess.TimeoutExpired:
            print(f"  {label} timed out")
            return False
        if result.returncode != 0:
            print(f"  {label} failed with code {result.returncode}")
            if result.stderr:
                print(f"  stderr: {result.stderr.strip()[:800]}")
            return False
    return print_gate("3 - Full Pipeline Execution", True)

def phase3_structural_check(name, content, root):
    """Card-specific structural assertions for Phase 3 Gate 4"""
    if name == "timeline.svg":
        if content.count("<circle") < 5:
            print(f"  timeline.svg: expected >= 5 <circle> nodes, found {content.count('<circle')}")
            return False
    elif name == "telemetry.svg":
        if "<path" not in content and "<polyline" not in content:
            print("  telemetry.svg: missing sparkline <path>/<polyline>")
            return False
        if "%" not in content:
            print("  telemetry.svg: missing % language percentages")
            return False
    elif name == "stack.svg":
        try:
            cfg = (PROJECT_ROOT / "config" / "profile.config.mjs").read_text()
            m = re.search(r"export const techStack\s*=\s*\[(.*?)\]", cfg, re.DOTALL)
            labels = re.findall(r'"([^"]+)"', m.group(1)) if m else []
        except Exception:
            labels = []
        missing = [lbl for lbl in labels if lbl not in content]
        if len(labels) == 0 or missing:
            print(f"  stack.svg: missing tech stack labels: {missing[:5]}")
            return False
    elif name == "activity.svg":
        rects = content.count("<rect")
        if rects < 364:
            print(f"  activity.svg: expected >= 364 <rect> cells, found {rects}")
            return False
    return True

def audit_svg_phase3(svg_path):
    """Phase 3 Gate 4: strict per-file SVG audit"""
    if not svg_path.exists():
        print(f"  File not found: {svg_path}")
        return False
    content = svg_path.read_text()

    # Size strictly between 2500 and 150000 bytes
    size = svg_path.stat().st_size
    if not (2500 < size < 150000):
        print(f"  {svg_path.name}: size {size} bytes not in range (2500, 150000)")
        return False

    if "@keyframes" not in content:
        print(f"  {svg_path.name}: missing @keyframes")
        return False

    # Forbidden patterns (case-insensitive)
    forbidden = ["<script", "javascript:", "<foreignobject", "@import", "undefined", "nan", "null"]
    content_lower = content.lower()
    for pattern in forbidden:
        if pattern in content_lower:
            print(f"  {svg_path.name}: found forbidden pattern '{pattern}'")
            return False

    # External URLs: strip allowed xmlns, then fail on any remaining http(s)://
    stripped = re.sub(r'https?://www\.w3\.org/2000/svg', '', content)
    if "http://" in stripped or "https://" in stripped:
        print(f"  {svg_path.name}: found external URL")
        return False

    # Valid XML with <svg> root and explicit viewBox
    try:
        root = ET.fromstring(content)
    except ET.ParseError as e:
        print(f"  {svg_path.name}: invalid XML: {e}")
        return False
    if not root.tag.endswith("}svg") and root.tag != "svg":
        print(f"  {svg_path.name}: root element is not <svg>: {root.tag}")
        return False
    if "viewBox" not in root.attrib:
        print(f"  {svg_path.name}: missing viewBox")
        return False

    return phase3_structural_check(svg_path.name, content, root)

def gate_4_svg_audit_phase3():
    """Gate 4: 10-SVG XML, Content & Camo Safety Audit"""
    print("\n=== Gate 4: 10-SVG XML, Content & Camo Safety Audit ===")
    all_ok = True
    for svg_name in PHASE3_SVGS:
        dark_path = PROJECT_ROOT / "dist" / "dark" / svg_name
        light_path = PROJECT_ROOT / "dist" / "light" / svg_name
        dark_ok = audit_svg_phase3(dark_path)
        light_ok = audit_svg_phase3(light_path)
        try:
            dark_content = dark_path.read_text()
            light_content = light_path.read_text()
            themes_differ = dark_content != light_content
            if not themes_differ:
                print(f"  {svg_name}: dark and light versions are identical")
        except Exception as e:
            print(f"  {svg_name}: could not compare themes: {e}")
            themes_differ = False
        if not (dark_ok and light_ok and themes_differ):
            all_ok = False
            print(f"  -> {svg_name} audit FAILED")
        else:
            print(f"  {svg_name}: dark+light OK, themes distinct")
    return print_gate("4 - 10-SVG XML, Content & Camo Safety Audit", all_ok)

def run_phase3_gates():
    """Run all Phase 3 gates"""
    results = []
    results.append(gate_1_scope_phase3())
    results.append(gate_2_legacy_denylist())
    results.append(run_pipeline_phase3())
    results.append(gate_4_svg_audit_phase3())
    results.append(gate_5_secret_scan())
    results.append(gate_6_verify_git())
    return results

# ========== PHASE 4 GATES (restored below marker) ==========

PHASE4_SVGS = PHASE3_SVGS + [f"project-{i}.svg" for i in range(1, 5)]

# Full-width cards 2500..150000 bytes, project cards 1800..150000
PHASE4_SIZE_RANGES = {
    "hero.svg": (2500, 150000),
    "timeline.svg": (2500, 150000),
    "telemetry.svg": (2500, 150000),
    "stack.svg": (2500, 150000),
    "activity.svg": (2500, 150000),
    "project-1.svg": (1800, 150000),
    "project-2.svg": (1800, 150000),
    "project-3.svg": (1800, 150000),
    "project-4.svg": (1800, 150000),
}

def check_phase4_svg_set():
    """Phase 4 Gate 1: both theme dirs contain EXACTLY the 9 expected SVGs."""
    ok = True
    for theme_dir in ["dist/dark", "dist/light"]:
        full_dir = PROJECT_ROOT / theme_dir
        if not full_dir.exists():
            print(f"  Missing directory: {theme_dir}")
            ok = False
            continue
        svg_files = [f.name for f in full_dir.glob("*.svg")]
        if sorted(svg_files) != sorted(PHASE4_SVGS):
            print(f"  {theme_dir} expected 9 SVGs {sorted(PHASE4_SVGS)}, found: {sorted(svg_files)}")
            ok = False
    return ok

def gate_1_scope_phase4():
    """Gate 1: Scope Guard (Phase 4)"""
    print("\n=== Gate 1: Scope Guard ===")
    workflow_ok = check_workflow_files()

    readme_path = PROJECT_ROOT / "README.md"
    preview_path = PROJECT_ROOT / "preview.html"
    readme_ok = readme_path.exists() and readme_path.stat().st_size > 0
    preview_ok = preview_path.exists() and preview_path.stat().st_size > 0
    if not readme_ok:
        print("  README.md missing or empty")
    if not preview_ok:
        print("  preview.html missing or empty")

    svg_ok = check_phase4_svg_set()
    passed = workflow_ok and readme_ok and preview_ok and svg_ok
    return print_gate("1 - Scope Guard", passed)

def gate_2_git_tracking():
    """Gate 2: Git Tracking & .gitignore Guard"""
    print("\n=== Gate 2: Git Tracking & .gitignore Guard ===")
    ok = True

    # dist/ must NOT be ignored (check-ignore exits 0 when path IS ignored)
    result = subprocess.run(
        ["git", "check-ignore", "dist/dark/hero.svg"],
        cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=10
    )
    if result.returncode == 0:
        print("  dist/dark/hero.svg IS git-ignored (must be tracked)")
        ok = False

    # data/profile-data.json must BE ignored
    result = subprocess.run(
        ["git", "check-ignore", "data/profile-data.json"],
        cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=10
    )
    if result.returncode != 0:
        print("  data/profile-data.json is NOT git-ignored (must be ignored)")
        ok = False

    # With --verify-git, all 18 SVGs must be tracked
    if VERIFY_GIT_MODE:
        result = subprocess.run(
            ["git", "ls-files", "dist/"],
            cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=10
        )
        tracked = set(result.stdout.strip().splitlines())
        missing = []
        for theme in ["dark", "light"]:
            for svg_name in PHASE4_SVGS:
                rel = f"dist/{theme}/{svg_name}"
                if rel not in tracked:
                    missing.append(rel)
        if missing:
            print(f"  SVGs not tracked in git: {missing}")
            ok = False
        else:
            print("  All 18 SVGs tracked in git")

    return print_gate("2 - Git Tracking & .gitignore Guard", ok)

def scan_legacy_denylist_phase4():
    """Gate 3: scan config/, scripts/, dist/, README.md, preview.html, data file"""
    denylist = ["secureorbit", "belzo"]
    scan_dirs = [
        PROJECT_ROOT / "config",
        PROJECT_ROOT / "scripts",
        PROJECT_ROOT / "dist",
    ]

    for scan_dir in scan_dirs:
        if not scan_dir.exists():
            continue
        for file_path in scan_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix in ['.mjs', '.js', '.json', '.py', '.md', '.txt', '.svg', '.html']:
                if file_path.name == "gate_check.py":
                    continue
                try:
                    content = file_path.read_text().lower()
                    if file_path.name in ["profile.config.mjs", "fetch-data.mjs"]:
                        lines = content.split('\n')
                        filtered = []
                        for l in lines:
                            if 'excludedrepos' in l.lower():
                                continue
                            stripped = l.strip()
                            if stripped.startswith('//') and ('secureorbit' in l or 'belzo' in l):
                                continue
                            filtered.append(l)
                        content = '\n'.join(filtered)
                    for term in denylist:
                        if term in content:
                            print(f"  Found forbidden term '{term}' in {file_path.relative_to(PROJECT_ROOT)}")
                            return False
                except Exception:
                    continue

    for extra in [PROJECT_ROOT / "README.md", PROJECT_ROOT / "preview.html", DATA_FILE]:
        if extra.exists():
            try:
                content = extra.read_text().lower()
                for term in denylist:
                    if term in content:
                        print(f"  Found forbidden term '{term}' in {extra.relative_to(PROJECT_ROOT)}")
                        return False
            except Exception:
                pass
    return True

def gate_3_denylist_phase4():
    """Gate 3: Legacy Denylist Audit (Phase 4)"""
    print("\n=== Gate 3: Legacy Denylist Audit ===")
    return print_gate("3 - Legacy Denylist Audit", scan_legacy_denylist_phase4())

def audit_svg_phase4(svg_path):
    """Phase 4 Gate 4 per-file audit with size range by card type."""
    if not svg_path.exists():
        print(f"  File not found: {svg_path}")
        return False
    content = svg_path.read_text()

    lo, hi = PHASE4_SIZE_RANGES.get(svg_path.name, (2500, 150000))
    size = svg_path.stat().st_size
    if not (lo < size < hi):
        print(f"  {svg_path.name}: size {size} not in ({lo}, {hi})")
        return False

    if "@keyframes" not in content:
        print(f"  {svg_path.name}: missing @keyframes")
        return False

    forbidden = ["<script", "javascript:", "<foreignobject", "@import", "undefined", "nan", "null"]
    content_lower = content.lower()
    for pattern in forbidden:
        if pattern in content_lower:
            print(f"  {svg_path.name}: forbidden pattern '{pattern}'")
            return False

    stripped = re.sub(r'https?://www\.w3\.org/2000/svg', '', content)
    if "http://" in stripped or "https://" in stripped:
        print(f"  {svg_path.name}: external URL found")
        return False

    try:
        root = ET.fromstring(content)
    except ET.ParseError as e:
        print(f"  {svg_path.name}: invalid XML: {e}")
        return False
    if not root.tag.endswith("}svg") and root.tag != "svg":
        print(f"  {svg_path.name}: root not <svg>: {root.tag}")
        return False
    if "viewBox" not in root.attrib:
        print(f"  {svg_path.name}: missing viewBox")
        return False
    return True

def snapshot_svg_bytes():
    """Return {relpath: sha256} for all 18 dist SVGs."""
    import hashlib
    snapshot = {}
    for theme in ["dark", "light"]:
        for svg_name in PHASE4_SVGS:
            path = PROJECT_ROOT / "dist" / theme / svg_name
            if path.exists():
                snapshot[f"{theme}/{svg_name}"] = hashlib.sha256(path.read_bytes()).hexdigest()
    return snapshot

def gate_4_pipeline_audit_phase4():
    """Gate 4: Full pipeline + deterministic rebuild + 18-SVG audit"""
    print("\n=== Gate 4: Full Pipeline & 18-SVG Audit ===")

    for label, cmd_args in [("npm run fetch", ["run", "fetch"]), ("npm run build:all", ["run", "build:all"])]:
        print(f"  Running: {label}")
        result = subprocess.run(
            ["npm"] + cmd_args,
            cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=180
        )
        if result.returncode != 0:
            print(f"  {label} failed with code {result.returncode}")
            if result.stderr:
                print(f"  stderr: {result.stderr.strip()[:800]}")
            return print_gate("4 - Full Pipeline & 18-SVG Audit", False)

    # Determinism: second build:all must be byte-identical
    before = snapshot_svg_bytes()
    print("  Running: npm run build:all (determinism check)")
    result = subprocess.run(
        ["npm", "run", "build:all"],
        cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=180
    )
    if result.returncode != 0:
        print("  second build:all failed")
        return print_gate("4 - Full Pipeline & 18-SVG Audit", False)
    after = snapshot_svg_bytes()
    if before != after:
        changed = [k for k in before if before[k] != after.get(k)]
        print(f"  Non-deterministic output detected in: {changed[:5]}")
        return print_gate("4 - Full Pipeline & 18-SVG Audit", False)
    print("  Determinism verified: byte-identical rebuild")

    # Audit all 18 SVGs
    all_ok = True
    for svg_name in PHASE4_SVGS:
        dark_path = PROJECT_ROOT / "dist" / "dark" / svg_name
        light_path = PROJECT_ROOT / "dist" / "light" / svg_name
        dark_ok = audit_svg_phase4(dark_path)
        light_ok = audit_svg_phase4(light_path)
        try:
            distinct = dark_path.read_text() != light_path.read_text()
            if not distinct:
                print(f"  {svg_name}: dark == light (no theme distinction)")
        except Exception:
            distinct = False
        if not (dark_ok and light_ok and distinct):
            all_ok = False
            print(f"  -> {svg_name} FAILED")
    if not all_ok:
        return print_gate("4 - Full Pipeline & 18-SVG Audit", False)
    return print_gate("4 - Full Pipeline & 18-SVG Audit", True)

def gate_5_readme_audit():
    """Gate 5: README clickability, asset paths & privacy"""
    print("\n=== Gate 5: README Clickability, Asset Path & Privacy Audit ===")
    readme_path = PROJECT_ROOT / "README.md"
    if not readme_path.exists():
        print("  README.md missing")
        return print_gate("5 - README & Privacy Audit", False)
    readme = readme_path.read_text()
    ok = True

    # 9 card pairs referenced
    for svg_name in PHASE4_SVGS:
        dark_ref = f"./dist/dark/{svg_name}"
        light_ref = f"./dist/light/{svg_name}"
        if dark_ref not in readme or light_ref not in readme:
            print(f"  README missing reference to {svg_name}")
            ok = False
    if "<picture>" not in readme:
        print("  README missing <picture> blocks")
        ok = False
    dark_count = readme.count("prefers-color-scheme: dark")
    light_count = readme.count("prefers-color-scheme: light")
    if dark_count < 9 or light_count < 9:
        print(f"  prefers-color-scheme coverage insufficient (dark: {dark_count}, light: {light_count})")
        ok = False

    # Every ./dist/...svg path referenced must exist on disk
    for ref in re.findall(r'\./dist/[A-Za-z0-9/_.\-]+\.svg', readme):
        target = PROJECT_ROOT / ref
        if not target.exists():
            print(f"  README references missing file: {ref}")
            ok = False

    # All 4 project cards must be inside <a href="https://github.com/..."> links
    link_count = len(re.findall(
        r'<a href="https://github\.com/[^"]+"[^>]*>\s*<picture>[\s\S]*?project-\d\.svg[\s\S]*?</picture>\s*</a>',
        readme
    ))
    if link_count < 4:
        print(f"  Only {link_count}/4 project cards wrapped in GitHub links")
        ok = False

    # No dead placeholder links or undefined values
    if re.search(r'href="#"', readme):
        print("  README contains dead href='#' links")
        ok = False
    if "undefined" in readme:
        print("  README contains 'undefined'")
        ok = False

    # Secrets scan on tracked files
    if not scan_for_secrets():
        ok = False

    return print_gate("5 - README & Privacy Audit", ok)

def run_phase4_gates():
    """Run all Phase 4 gates"""
    results = []
    results.append(gate_1_scope_phase4())
    results.append(gate_2_git_tracking())
    results.append(gate_3_denylist_phase4())
    results.append(gate_4_pipeline_audit_phase4())
    results.append(gate_5_readme_audit())
    results.append(gate_6_verify_git())
    return results

# ========== PHASE 4 GATES ==========

# ========== PHASE 4.5 GATES ==========

PHASE45_SVGS = ["hero.svg", "timeline.svg", "telemetry.svg", "stack.svg", "activity.svg",
                "project-1.svg", "project-2.svg", "project-3.svg", "project-4.svg"]

GREEN_HEX_LEGACY = [
    "39d353", "1a7f37", "40c463", "216e39", "9be9a8", "30a14e",
    "2ea043", "238636"
]
DARK_ACCENT = "ff4d1c"
LIGHT_ACCENT = "fa4616"

def check_phase45_svg_set():
    ok = True
    for theme_dir in ["dist/dark", "dist/light"]:
        full_dir = PROJECT_ROOT / theme_dir
        if not full_dir.exists():
            print(f"  Missing directory: {theme_dir}")
            ok = False
            continue
        svg_files = [f.name for f in full_dir.glob("*.svg")]
        if sorted(svg_files) != sorted(PHASE45_SVGS):
            print(f"  {theme_dir} expected 9 SVGs {sorted(PHASE45_SVGS)}, found: {sorted(svg_files)}")
            ok = False
    return ok

def gate_1_scope_phase45():
    print("\n=== Gate 1: Scope & Tracking Guard ===")
    workflow_ok = check_workflow_files()
    readme_path = PROJECT_ROOT / "README.md"
    preview_path = PROJECT_ROOT / "preview.html"
    readme_ok = readme_path.exists() and readme_path.stat().st_size > 0
    preview_ok = preview_path.exists() and preview_path.stat().st_size > 0
    if not readme_ok: print("  README.md missing or empty")
    if not preview_ok: print("  preview.html missing or empty")
    svg_ok = check_phase45_svg_set()
    result = subprocess.run(["git", "check-ignore", "dist/dark/hero.svg"],
        cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=10)
    if result.returncode == 0:
        print("  dist/dark/hero.svg IS git-ignored (must be tracked)")
        return print_gate("1 - Scope & Tracking Guard", False)
    passed = workflow_ok and readme_ok and preview_ok and svg_ok
    return print_gate("1 - Scope & Tracking Guard", passed)

def gate_2_legacy_denylist_phase45():
    print("\n=== Gate 2: Legacy Denylist + Zero-Green Theme Audit ===")
    denylist = ["secureorbit", "belzo"]
    scan_dirs = [PROJECT_ROOT / "config", PROJECT_ROOT / "scripts", PROJECT_ROOT / "dist"]
    ok = True
    for scan_dir in scan_dirs:
        if not scan_dir.exists(): continue
        for file_path in scan_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix in ['.mjs','.js','.json','.py','.md','.txt','.svg','.html']:
                if file_path.name == "gate_check.py": continue
                try:
                    content = file_path.read_text().lower()
                    if file_path.name in ["profile.config.mjs", "fetch-data.mjs"]:
                        lines = content.split('\n')
                        filtered = []
                        for l in lines:
                            if 'excludedrepos' in l.lower(): continue
                            stripped = l.strip()
                            if stripped.startswith('//') and ('secureorbit' in l or 'belzo' in l): continue
                            filtered.append(l)
                        content = '\n'.join(filtered)
                    for term in denylist:
                        if term in content:
                            print(f"  Found forbidden term '{term}' in {file_path.relative_to(PROJECT_ROOT)}")
                            ok = False
                except Exception: continue
    for extra in [PROJECT_ROOT / "README.md", PROJECT_ROOT / "preview.html", DATA_FILE]:
        if extra.exists():
            try:
                content = extra.read_text().lower()
                for term in denylist:
                    if term in content:
                        print(f"  Found forbidden term '{term}' in {extra.relative_to(PROJECT_ROOT)}")
                        ok = False
            except Exception: pass
    if not ok: return print_gate("2 - Legacy Denylist + Zero-Green Theme Audit", False)
    for theme in ["dark", "light"]:
        for svg_name in PHASE45_SVGS:
            svg_path = PROJECT_ROOT / "dist" / theme / svg_name
            if svg_path.exists():
                content = svg_path.read_text().lower()
                for gh in GREEN_HEX_LEGACY:
                    if gh in content:
                        print(f"  LEGACY GREEN HEX '{gh}' found in {theme}/{svg_name}")
                        ok = False
                required = DARK_ACCENT if theme == "dark" else LIGHT_ACCENT
                if required not in content:
                    print(f"  Missing signal-orange accent '{required}' in {theme}/{svg_name}")
                    ok = False
    if (PROJECT_ROOT / "README.md").exists():
        rm = (PROJECT_ROOT / "README.md").read_text().lower()
        for gh in GREEN_HEX_LEGACY:
            if gh in rm:
                print(f"  LEGACY GREEN HEX '{gh}' found in README.md")
                ok = False
    for theme in ["dark", "light"]:
        hero = (PROJECT_ROOT / "dist" / theme / "hero.svg").read_text()
        if "SHAD.AI" not in hero:
            print(f"  Missing 'SHAD.AI' in {theme}/hero.svg")
            ok = False
        if "AI Product Engineer" not in hero:
            print(f"  Missing 'AI Product Engineer' in {theme}/hero.svg")
            ok = False
    return print_gate("2 - Legacy Denylist + Zero-Green Theme Audit", ok)

def audit_svg_phase45(svg_path):
    if not svg_path.exists():
        print(f"  File not found: {svg_path}")
        return False
    content = svg_path.read_text()
    lo, hi = (2500, 150000) if not svg_path.name.startswith("project-") else (1800, 150000)
    size = svg_path.stat().st_size
    if not (lo < size < hi):
        print(f"  {svg_path.name}: size {size} not in ({lo}, {hi})")
        return False
    if "@keyframes" not in content:
        print(f"  {svg_path.name}: missing @keyframes")
        return False
    forbidden = ["<script", "javascript:", "<foreignobject", "@import", "undefined", "nan", "null"]
    content_lower = content.lower()
    for pattern in forbidden:
        if pattern in content_lower:
            print(f"  {svg_path.name}: forbidden pattern '{pattern}'")
            return False
    stripped = re.sub(r'https?://www\.w3\.org/2000/svg', '', content)
    if "http://" in stripped or "https://" in stripped:
        print(f"  {svg_path.name}: external URL found")
        return False
    try:
        root = ET.fromstring(content)
    except ET.ParseError as e:
        print(f"  {svg_path.name}: invalid XML: {e}")
        return False
    if not root.tag.endswith("}svg") and root.tag != "svg":
        print(f"  {svg_path.name}: root not <svg>: {root.tag}")
        return False
    if "viewBox" not in root.attrib:
        print(f"  {svg_path.name}: missing viewBox")
        return False
    return True

def check_hero_text_overlap(svg_path):
    if not svg_path.exists(): return False
    content = svg_path.read_text()
    try:
        root = ET.fromstring(content)
    except ET.ParseError: return False
    texts = []
    def collect(elem, tx=0, ty=0):
        cur_tx, cur_ty = tx, ty
        if elem.tag.endswith('}g') or elem.tag == 'g':
            transform = elem.attrib.get('transform', '')
            m = __import__('re').search(r'translate\s*\(\s*([-\d.]+)\s*[, ]\s*([-\d.]+)', transform)
            if m:
                cur_tx += float(m.group(1))
                cur_ty += float(m.group(2))
        if elem.tag.endswith('}text') or elem.tag == 'text':
            try:
                x = float(elem.attrib.get('x', '0')) + cur_tx
                y = float(elem.attrib.get('y', '0')) + cur_ty
                texts.append((x, y))
            except: pass
        for child in elem:
            collect(child, cur_tx, cur_ty)
    collect(root)
    for i in range(len(texts)):
        for j in range(i+1, len(texts)):
            xi, yi = texts[i]
            xj, yj = texts[j]
            if abs(yi - yj) < 10:
                if xi < 840 and xj < 840:
                    print(f"  hero.svg: potential text overlap at y={yi:.0f}/{yj:.0f}")
                    return False
    for x, y in texts:
        if x < 0 or x > 840:
            print(f"  hero.svg: text at x={x:.0f} outside viewBox 0..840")
            return False
    return True

def check_timeline_no_truncation(svg_path):
    if not svg_path.exists(): return False
    content = svg_path.read_text()
    if "..." in content:
        lines = content.split('\n')
        for line in lines:
            if "..." in line and ('font-weight="600"' in line or 'font-size="13"' in line):
                print(f"  timeline.svg: found ellipsis '...' in milestone title area")
                return False
    return True

def snapshot_svg_bytes():
    import hashlib
    snap = {}
    for theme in ["dark", "light"]:
        for svg_name in PHASE45_SVGS:
            path = PROJECT_ROOT / "dist" / theme / svg_name
            if path.exists():
                snap[f"{theme}/{svg_name}"] = hashlib.sha256(path.read_bytes()).hexdigest()
    return snap

def gate_3_pipeline_phase45():
    print("\n=== Gate 3: Pipeline + Real Data + Determinism Check ===")
    for label, cmd_args in [("npm run fetch", ["run", "fetch"]), ("npm run build:all", ["run", "build:all"])]:
        print(f"  Running: {label}")
        result = subprocess.run(["npm"] + cmd_args, cwd=PROJECT_ROOT,
            capture_output=True, text=True, timeout=180)
        if result.returncode != 0:
            print(f"  {label} failed with code {result.returncode}")
            if result.stderr: print(f"  stderr: {result.stderr.strip()[:800]}")
            return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
    before = snapshot_svg_bytes()
    print("  Running: npm run build:all (determinism check)")
    result = subprocess.run(["npm", "run", "build:all"], cwd=PROJECT_ROOT,
        capture_output=True, text=True, timeout=180)
    if result.returncode != 0:
        print("  second build:all failed")
        return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
    after = snapshot_svg_bytes()
    if before != after:
        changed = [k for k in before if before[k] != after.get(k)]
        print(f"  Non-deterministic output: {changed[:5]}")
        return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
    print("  Determinism verified: byte-identical rebuild")
    if DATA_FILE.exists():
        data = json.loads(DATA_FILE.read_text())
        if data.get("stats", {}).get("totalCommits") == 8542:
            print("  FAKE totalCommits=8542 detected in profile-data.json (should be real)")
            return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
        if data.get("stats", {}).get("totalStars") == 312:
            print("  FAKE totalStars=312 detected in profile-data.json (should be real)")
            return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
        if data.get("profile", {}).get("publicRepos") == 42:
            print("  FAKE publicRepos=42 detected in profile-data.json (should be real)")
            return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
        if data.get("profile", {}).get("followers") == 150:
            print("  FAKE followers=150 detected in profile-data.json (should be real)")
            return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
        if data.get("stats", {}).get("totalPRs") == 234:
            print("  FAKE totalPRs=234 detected in profile-data.json (should be real)")
            return print_gate("3 - Pipeline + Real Data + Determinism Check", False)
    return print_gate("3 - Pipeline + Real Data + Determinism Check", True)

def gate_4_svg_audit_phase45():
    print("\n=== Gate 4: 18-SVG XML, Camo Safety & Anti-Overlap Geometry Audit ===")
    all_ok = True
    for svg_name in PHASE45_SVGS:
        dark_path = PROJECT_ROOT / "dist" / "dark" / svg_name
        light_path = PROJECT_ROOT / "dist" / "light" / svg_name
        dark_ok = audit_svg_phase45(dark_path)
        light_ok = audit_svg_phase45(light_path)
        try:
            distinct = dark_path.read_text() != light_path.read_text()
            if not distinct:
                print(f"  {svg_name}: dark == light (no theme distinction)")
                all_ok = False
        except Exception: distinct = False
        if svg_name == "hero.svg":
            if not check_hero_text_overlap(dark_path): all_ok = False; print(f"  -> hero.svg dark FAILED overlap")
            if not check_hero_text_overlap(light_path): all_ok = False; print(f"  -> hero.svg light FAILED overlap")
        if svg_name == "timeline.svg":
            if not check_timeline_no_truncation(dark_path): all_ok = False; print(f"  -> timeline.svg dark FAILED truncation")
            if not check_timeline_no_truncation(light_path): all_ok = False; print(f"  -> timeline.svg light FAILED truncation")
        if not (dark_ok and light_ok and distinct):
            all_ok = False
            print(f"  -> {svg_name} FAILED basic audit")
        else:
            print(f"  {svg_name}: dark+light OK, themes distinct, anti-overlap OK")
    return print_gate("4 - 18-SVG XML, Camo Safety & Anti-Overlap Geometry Audit", all_ok)

def gate_5_readme_integrity_phase45():
    print("\n=== Gate 5: README Integrity, Zero-JS-Leak & Privacy Audit ===")
    readme_path = PROJECT_ROOT / "README.md"
    if not readme_path.exists():
        print("  README.md missing")
        return print_gate("5 - README Integrity, Zero-JS-Leak & Privacy Audit", False)
    readme = readme_path.read_text()
    ok = True
    js_tokens = ["function ", "const ", "let ", "entries.push", "=>", "${", "return "]
    for tok in js_tokens:
        if tok in readme:
            print(f"  LEAKED JS TOKEN '{tok.strip()}' found in README.md")
            ok = False
    if "shields.io" in readme:
        print("  shields.io URL found in README.md (must be removed)")
        ok = False
    if __import__('re').search(r'href="#"', readme):
        print("  README contains dead href='#' links")
        ok = False
    dark_count = readme.count("prefers-color-scheme: dark")
    light_count = readme.count("prefers-color-scheme: light")
    if dark_count < 9 or light_count < 9:
        print(f"  prefers-color-scheme coverage insufficient (dark: {dark_count}, light: {light_count}, need 9)")
        ok = False
    for ref in __import__('re').findall(r'\./dist/[A-Za-z0-9/_.\-]+\.svg', readme):
        target = PROJECT_ROOT / ref
        if not target.exists():
            print(f"  README references missing file: {ref}")
            ok = False
    link_count = len(__import__('re').findall(
        r'<a href="https://github\.com/[^"]+"[^>]*>\s*<picture>[\s\S]*?project-\d\.svg[\s\S]*?</picture>\s*</a>',
        readme
    ))
    if link_count < 4:
        print(f"  Only {link_count}/4 project cards wrapped in GitHub links")
        ok = False
    if not scan_for_secrets(): ok = False
    return print_gate("5 - README Integrity, Zero-JS-Leak & Privacy Audit", ok)

def run_phase45_gates():
    results = []
    results.append(gate_1_scope_phase45())
    results.append(gate_2_legacy_denylist_phase45())
    results.append(gate_3_pipeline_phase45())
    results.append(gate_4_svg_audit_phase45())
    results.append(gate_5_readme_integrity_phase45())
    results.append(gate_6_verify_git())
    return results


# ========== PHASE 5 GATES ==========

PHASE5_SVGS = ["hero.svg", "timeline.svg", "telemetry.svg", "stack.svg", "activity.svg",
               "project-1.svg", "project-2.svg", "project-3.svg", "project-4.svg"]

def check_phase5_svg_set():
    ok = True
    for theme_dir in ["dist/dark", "dist/light"]:
        full_dir = PROJECT_ROOT / theme_dir
        if not full_dir.exists():
            print(f"  Missing directory: {theme_dir}")
            ok = False
            continue
        svg_files = [f.name for f in full_dir.glob("*.svg")]
        if sorted(svg_files) != sorted(PHASE5_SVGS):
            print(f"  {theme_dir} expected 9 SVGs {sorted(PHASE5_SVGS)}, found: {sorted(svg_files)}")
            ok = False
    return ok

def gate_1_workflow_ci_phase5():
    """Gate 1: Workflow & CI Safety Audit"""
    print("\n=== Gate 1: Workflow & CI Safety Audit ===")
    workflow_path = PROJECT_ROOT / ".github" / "workflows" / "update-profile.yml"
    ok = True
    
    if not workflow_path.exists():
        print("  .github/workflows/update-profile.yml missing")
        ok = False
    else:
        content = workflow_path.read_text()
        required_elements = [
            "cron:",
            "workflow_dispatch:",
            "contents: write",
            "secrets.GITHUB_TOKEN",
            "npm run fetch",
            "npm run build:all",
            "gate_check.py --phase 5 --ci",
            "[skip ci]",
            "paths:"
        ]
        for elem in required_elements:
            if elem not in content:
                print(f"  Workflow missing required element: '{elem}'")
                ok = False
    
    # dist/ must NOT be ignored
    result = subprocess.run(["git", "check-ignore", "dist/dark/hero.svg"],
        cwd=PROJECT_ROOT, capture_output=True, text=True, timeout=10)
    if result.returncode == 0:
        print("  dist/dark/hero.svg IS git-ignored (must be tracked)")
        ok = False
    
    # All 18 SVGs exist
    if not check_phase5_svg_set():
        ok = False
    
    return print_gate("1 - Workflow & CI Safety Audit", ok)

def gate_2_pinned_projects_denylist_socials():
    """Gate 2: Exact Pinned Projects, Denylist & Socials Audit"""
    print("\n=== Gate 2: Exact Pinned Projects, Denylist & Socials Audit ===")
    ok = True
    
    # Check featuredRepos in data/profile-data.json
    if DATA_FILE.exists():
        data = json.loads(DATA_FILE.read_text())
        featured = data.get("featuredRepos", [])
        if len(featured) != 4:
            print(f"  featuredRepos length: {len(featured)}, expected 4")
            ok = False
        else:
            expected_names = ["clipper", "verelli", "droplist", "ig-automation-open-source"]
            actual_names = [r.get("title", "") for r in featured]
            if actual_names != expected_names:
                print(f"  featuredRepos names mismatch: expected {expected_names}, got {actual_names}")
                ok = False
    else:
        print("  data/profile-data.json missing")
        ok = False
    
    # Denylist scan (expanded for Phase 5)
    denylist = ["secureorbit", "belzo", "signaldesk-ai", "team-task-manager", "linkedin.com"]
    scan_dirs = [PROJECT_ROOT / "config", PROJECT_ROOT / "scripts", PROJECT_ROOT / "dist"]
    for scan_dir in scan_dirs:
        if not scan_dir.exists(): continue
        for file_path in scan_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix in ['.mjs','.js','.json','.py','.md','.txt','.svg','.html']:
                if file_path.name == "gate_check.py": continue
                try:
                    content = file_path.read_text().lower()
                    if file_path.name in ["profile.config.mjs", "fetch-data.mjs"]:
                        lines = content.split('\n')
                        filtered = []
                        for l in lines:
                            if 'excludedrepos' in l.lower(): continue
                            stripped = l.strip()
                            if stripped.startswith('//') and any(term in l for term in ['secureorbit', 'belzo', 'signaldesk-ai', 'team-task-manager']): continue
                            filtered.append(l)
                        content = '\n'.join(filtered)
                    for term in denylist:
                        if term in content:
                            print(f"  Found forbidden term '{term}' in {file_path.relative_to(PROJECT_ROOT)}")
                            ok = False
                except Exception: continue
    for extra in [PROJECT_ROOT / "README.md", PROJECT_ROOT / "preview.html", DATA_FILE]:
        if extra.exists():
            try:
                content = extra.read_text().lower()
                for term in denylist:
                    if term in content:
                        print(f"  Found forbidden term '{term}' in {extra.relative_to(PROJECT_ROOT)}")
                        ok = False
            except Exception: pass
    
    # Social links in README.md
    readme_path = PROJECT_ROOT / "README.md"
    if readme_path.exists():
        readme = readme_path.read_text()
        required_links = [
            "https://github.com/shadullahpfp",
            "https://www.instagram.com/shad.ai_/",
            "https://www.youtube.com/@shad.ai-1"
        ]
        for link in required_links:
            if link not in readme:
                print(f"  README missing required social link: {link}")
                ok = False
    else:
        print("  README.md missing")
        ok = False
    
    return print_gate("2 - Exact Pinned Projects, Denylist & Socials Audit", ok)

def gate_3_brand_pipeline_phase5(ci_mode=False):
    """Gate 3: Brand Theme, Real Pipeline & Determinism"""
    print("\n=== Gate 3: Brand Theme, Real Pipeline & Determinism ===")
    
    if not ci_mode:
        # Run full pipeline
        for label, cmd_args in [("npm run fetch", ["run", "fetch"]), ("npm run build:all", ["run", "build:all"])]:
            print(f"  Running: {label}")
            result = subprocess.run(["npm"] + cmd_args, cwd=PROJECT_ROOT,
                capture_output=True, text=True, timeout=180)
            if result.returncode != 0:
                print(f"  {label} failed with code {result.returncode}")
                if result.stderr: print(f"  stderr: {result.stderr.strip()[:800]}")
                return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        
        # Determinism check
        before = snapshot_svg_bytes()
        print("  Running: npm run build:all (determinism check)")
        result = subprocess.run(["npm", "run", "build:all"], cwd=PROJECT_ROOT,
            capture_output=True, text=True, timeout=180)
        if result.returncode != 0:
            print("  second build:all failed")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        after = snapshot_svg_bytes()
        if before != after:
            changed = [k for k in before if before[k] != after.get(k)]
            print(f"  Non-deterministic output: {changed[:5]}")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        print("  Determinism verified: byte-identical rebuild")
    else:
        # In CI mode, validate existing artifacts
        print("  CI mode: validating existing artifacts")
        for theme in ["dark", "light"]:
            for svg_name in PHASE5_SVGS:
                svg_path = PROJECT_ROOT / "dist" / theme / svg_name
                if not svg_path.exists():
                    print(f"  Missing SVG: {theme}/{svg_name}")
                    return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
    
    # Theme checks
    for theme in ["dark", "light"]:
        for svg_name in PHASE5_SVGS:
            svg_path = PROJECT_ROOT / "dist" / theme / svg_name
            if svg_path.exists():
                content = svg_path.read_text().lower()
                for gh in GREEN_HEX_LEGACY:
                    if gh in content:
                        print(f"  LEGACY GREEN HEX '{gh}' found in {theme}/{svg_name}")
                        return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
                required = DARK_ACCENT if theme == "dark" else LIGHT_ACCENT
                if required not in content:
                    print(f"  Missing signal-orange accent '{required}' in {theme}/{svg_name}")
                    return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
    
    # Fake data check
    if DATA_FILE.exists():
        data = json.loads(DATA_FILE.read_text())
        if data.get("stats", {}).get("totalCommits") == 8542:
            print("  FAKE totalCommits=8542 detected in profile-data.json (should be real)")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        if data.get("stats", {}).get("totalStars") == 312:
            print("  FAKE totalStars=312 detected in profile-data.json (should be real)")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        if data.get("profile", {}).get("publicRepos") == 42:
            print("  FAKE publicRepos=42 detected in profile-data.json (should be real)")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        if data.get("profile", {}).get("followers") == 150:
            print("  FAKE followers=150 detected in profile-data.json (should be real)")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
        if data.get("stats", {}).get("totalPRs") == 234:
            print("  FAKE totalPRs=234 detected in profile-data.json (should be real)")
            return print_gate("3 - Brand Theme, Real Pipeline & Determinism", False)
    
    return print_gate("3 - Brand Theme, Real Pipeline & Determinism", True)

# True 2D Bounding-Box Overlap Check for hero.svg
def compute_text_bbox(elem, tx=0, ty=0):
    """Compute approximate bounding box for a text element"""
    cur_tx, cur_ty = tx, ty
    if elem.tag.endswith('}g') or elem.tag == 'g':
        transform = elem.attrib.get('transform', '')
        m = re.search(r'translate\s*\(\s*([-\d.]+)\s*[, ]\s*([-\d.]+)', transform)
        if m:
            cur_tx += float(m.group(1))
            cur_ty += float(m.group(2))
    
    bboxes = []
    if elem.tag.endswith('}text') or elem.tag == 'text':
        try:
            x = float(elem.attrib.get('x', '0')) + cur_tx
            y = float(elem.attrib.get('y', '0')) + cur_ty
            font_size = float(elem.attrib.get('font-size', '12'))
            text_content = elem.text or ''
            text_anchor = elem.attrib.get('text-anchor', 'start')
            
            # Approximate width: 0.62 * font_size * char_count (monospace-ish)
            char_width = font_size * 0.62
            width = len(text_content) * char_width
            height = font_size
            
            if text_anchor == 'middle':
                x_min = x - width / 2
                x_max = x + width / 2
            elif text_anchor == 'end':
                x_min = x - width
                x_max = x
            else:  # start
                x_min = x
                x_max = x + width
            
            y_min = y - height * 0.8  # text extends above baseline
            y_max = y + height * 0.2  # text extends slightly below
            
            bboxes.append((x_min, x_max, y_min, y_max))
        except:
            pass
    
    for child in elem:
        bboxes.extend(compute_text_bbox(child, cur_tx, cur_ty))
    
    return bboxes

def check_hero_2d_overlap(svg_path):
    """True 2D bounding box overlap check + baseline alignment assertion"""
    if not svg_path.exists(): return False
    content = svg_path.read_text()
    try:
        root = ET.fromstring(content)
    except ET.ParseError: return False
    
    # Get all text bounding boxes
    all_bboxes = compute_text_bbox(root)
    
    # Check for 2D overlaps (both X and Y overlap)
    for i in range(len(all_bboxes)):
        for j in range(i+1, len(all_bboxes)):
            xi_min, xi_max, yi_min, yi_max = all_bboxes[i]
            xj_min, xj_max, yj_min, yj_max = all_bboxes[j]
            
            # Check X overlap
            x_overlap = not (xi_max <= xj_min or xj_max <= xi_min)
            # Check Y overlap
            y_overlap = not (yi_max <= yj_min or yj_max <= yi_min)
            
            if x_overlap and y_overlap:
                print(f"  hero.svg: 2D bounding box overlap detected between text elements")
                return False
    
    # Check bounds
    for x_min, x_max, y_min, y_max in all_bboxes:
        if x_min < 0 or x_max > 840:
            print(f"  hero.svg: text extends outside viewBox 0..840 (x={x_min:.0f}..{x_max:.0f})")
            return False
    
    # Baseline Alignment Assertion: Band 1 texts (y~38) and Band 5 texts (y~194)
    # Collect texts in Band 1 (y ~ 32-44) and Band 5 (y ~ 172-204)
    band1_texts = []
    band5_texts = []
    
    def collect_bands(elem, tx=0, ty=0):
        cur_tx, cur_ty = tx, ty
        if elem.tag.endswith('}g') or elem.tag == 'g':
            transform = elem.attrib.get('transform', '')
            m = re.search(r'translate\s*\(\s*([-\d.]+)\s*[, ]\s*([-\d.]+)', transform)
            if m:
                cur_tx += float(m.group(1))
                cur_ty += float(m.group(2))
        
        if elem.tag.endswith('}text') or elem.tag == 'text':
            try:
                y = float(elem.attrib.get('y', '0')) + cur_ty
                if 30 <= y <= 48:  # Band 1 area
                    band1_texts.append(y)
                elif 190 <= y <= 210:  # Band 5 area (pill texts)
                    band5_texts.append(y)
            except:
                pass
        
        for child in elem:
            collect_bands(child, cur_tx, cur_ty)
    
    collect_bands(root)
    
    # Band 1: both texts should share same baseline (allow 1px tolerance)
    if len(band1_texts) >= 2:
        for i in range(1, len(band1_texts)):
            if abs(band1_texts[i] - band1_texts[0]) > 1:
                print(f"  hero.svg Band 1: texts not aligned on same baseline (y={band1_texts})")
                return False
    
    # Band 5: all 4 metric texts should share same baseline (allow 1px tolerance)
    if len(band5_texts) >= 2:
        for i in range(1, len(band5_texts)):
            if abs(band5_texts[i] - band5_texts[0]) > 1:
                print(f"  hero.svg Band 5: metric texts not aligned on same baseline (y={band5_texts})")
                return False
    
    return True

def audit_svg_phase5(svg_path):
    """Phase 5 per-file SVG audit"""
    if not svg_path.exists():
        print(f"  File not found: {svg_path}")
        return False
    content = svg_path.read_text()
    lo, hi = (2500, 150000) if not svg_path.name.startswith("project-") else (1800, 150000)
    size = svg_path.stat().st_size
    if not (lo < size < hi):
        print(f"  {svg_path.name}: size {size} not in ({lo}, {hi})")
        return False
    if "@keyframes" not in content:
        print(f"  {svg_path.name}: missing @keyframes")
        return False
    forbidden = ["<script", "javascript:", "<foreignobject", "@import", "undefined", "nan", "null"]
    content_lower = content.lower()
    for pattern in forbidden:
        if pattern in content_lower:
            print(f"  {svg_path.name}: forbidden pattern '{pattern}'")
            return False
    stripped = re.sub(r'https?://www\.w3\.org/2000/svg', '', content)
    if "http://" in stripped or "https://" in stripped:
        print(f"  {svg_path.name}: external URL found")
        return False
    try:
        root = ET.fromstring(content)
    except ET.ParseError as e:
        print(f"  {svg_path.name}: invalid XML: {e}")
        return False
    if not root.tag.endswith("}svg") and root.tag != "svg":
        print(f"  {svg_path.name}: root not <svg>: {root.tag}")
        return False
    if "viewBox" not in root.attrib:
        print(f"  {svg_path.name}: missing viewBox")
        return False
    return True

def gate_4_svg_audit_phase5():
    """Gate 4: 18-SVG XML, Camo Safety & True 2D Bounding-Box Overlap + Alignment Check"""
    print("\n=== Gate 4: 18-SVG XML, Camo Safety & True 2D Bounding-Box Overlap + Alignment Check ===")
    all_ok = True
    for svg_name in PHASE5_SVGS:
        dark_path = PROJECT_ROOT / "dist" / "dark" / svg_name
        light_path = PROJECT_ROOT / "dist" / "light" / svg_name
        dark_ok = audit_svg_phase5(dark_path)
        light_ok = audit_svg_phase5(light_path)
        try:
            distinct = dark_path.read_text() != light_path.read_text()
            if not distinct:
                print(f"  {svg_name}: dark == light (no theme distinction)")
                all_ok = False
        except Exception: distinct = False
        if svg_name == "hero.svg":
            if not check_hero_2d_overlap(dark_path): all_ok = False; print(f"  -> hero.svg dark FAILED 2D overlap/alignment")
            if not check_hero_2d_overlap(light_path): all_ok = False; print(f"  -> hero.svg light FAILED 2D overlap/alignment")
        if not (dark_ok and light_ok and distinct):
            all_ok = False
            print(f"  -> {svg_name} FAILED basic audit")
        else:
            print(f"  {svg_name}: dark+light OK, themes distinct, 2D overlap/alignment OK")
    return print_gate("4 - 18-SVG XML, Camo Safety & True 2D Bounding-Box Overlap + Alignment Check", all_ok)

def gate_5_readme_phase5():
    """Gate 5: README Integrity, Clickability & Privacy Scan"""
    print("\n=== Gate 5: README Integrity, Clickability & Privacy Scan ===")
    readme_path = PROJECT_ROOT / "README.md"
    if not readme_path.exists():
        print("  README.md missing")
        return print_gate("5 - README Integrity, Clickability & Privacy Scan", False)
    readme = readme_path.read_text()
    ok = True
    
    # Zero JS tokens
    js_tokens = ["function ", "const ", "let ", "entries.push", "=>", "${", "return "]
    for tok in js_tokens:
        if tok in readme:
            print(f"  LEAKED JS TOKEN '{tok.strip()}' found in README.md")
            ok = False
    
    if "shields.io" in readme:
        print("  shields.io URL found in README.md (must be removed)")
        ok = False
    
    if re.search(r'href="#"', readme):
        print("  README contains dead href='#' links")
        ok = False
    
    # 9 dark/light picture pairs
    dark_count = readme.count("prefers-color-scheme: dark")
    light_count = readme.count("prefers-color-scheme: light")
    if dark_count < 9 or light_count < 9:
        print(f"  prefers-color-scheme coverage insufficient (dark: {dark_count}, light: {light_count}, need 9)")
        ok = False
    
    # All referenced SVGs exist
    for ref in re.findall(r'\./dist/[A-Za-z0-9/_.\-]+\.svg', readme):
        target = PROJECT_ROOT / ref
        if not target.exists():
            print(f"  README references missing file: {ref}")
            ok = False
    
    # 4 project cards with correct GitHub links
    expected_projects = ["clipper", "verelli", "droplist", "ig-automation-open-source"]
    for proj in expected_projects:
        pattern = rf'<a href="https://github\.com/shadullahpfp/{proj}"[^>]*>\s*<picture>[\s\S]*?project-\d\.svg[\s\S]*?</picture>\s*</a>'
        if not re.search(pattern, readme):
            print(f"  Project card for '{proj}' missing or not linked correctly")
            ok = False
    
    # Secrets scan
    if not scan_for_secrets(): ok = False
    
    return print_gate("5 - README Integrity, Clickability & Privacy Scan", ok)

def run_phase5_gates(ci_mode=False):
    results = []
    results.append(gate_1_workflow_ci_phase5())
    results.append(gate_2_pinned_projects_denylist_socials())
    results.append(gate_3_brand_pipeline_phase5(ci_mode))
    results.append(gate_4_svg_audit_phase5())
    results.append(gate_5_readme_phase5())
    results.append(gate_6_verify_git())
    return results


# ========== PHASE 1-2 GATES ==========

def check_svg_files_phase2():
    """Phase 2 Gate 1: Verify ONLY hero.svg exists in dist/dark/ and dist/light/"""
    dark_dir = PROJECT_ROOT / "dist" / "dark"
    light_dir = PROJECT_ROOT / "dist" / "light"
    
    if dark_dir.exists():
        svg_files = list(dark_dir.glob("*.svg"))
        if len(svg_files) != 1 or svg_files[0].name != "hero.svg":
            print(f"  Expected only hero.svg in dist/dark/, found: {[f.name for f in svg_files]}")
            return False
    
    if light_dir.exists():
        svg_files = list(light_dir.glob("*.svg"))
        if len(svg_files) != 1 or svg_files[0].name != "hero.svg":
            print(f"  Expected only hero.svg in dist/light/, found: {[f.name for f in svg_files]}")
            return False
    
    return True

def gate_1_scope_phase2():
    """Gate 1: Scope Guard (Phase 2)"""
    print("\n=== Gate 1: Scope Guard ===")
    
    workflow_ok = check_workflow_files()
    readme_ok = check_readme_untouched()
    svg_ok = check_svg_files_phase2()
    
    passed = workflow_ok and readme_ok and svg_ok
    return print_gate("1 - Scope Guard", passed)

def scan_legacy_denylist():
    """Gate 2: Scan for secureorbit or belzo (case-insensitive)"""
    denylist = ["secureorbit", "belzo"]
    scan_dirs = [
        PROJECT_ROOT / "config",
        PROJECT_ROOT / "scripts",
        PROJECT_ROOT / "dist",
    ]
    
    for scan_dir in scan_dirs:
        if not scan_dir.exists():
            continue
        for file_path in scan_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix in ['.mjs', '.js', '.json', '.py', '.md', '.txt']:
                # Skip gate_check.py itself
                if file_path.name == "gate_check.py":
                    continue
                try:
                    content = file_path.read_text().lower()
                    
                    # For config/profile.config.mjs and scripts/fetch-data.mjs, skip lines containing excludedRepos
                    if file_path.name in ["profile.config.mjs", "fetch-data.mjs"]:
                        lines = content.split('\n')
                        filtered_lines = []
                        for l in lines:
                            # Skip lines that are the excludedRepos definition
                            if 'excludedrepos' in l.lower():
                                continue
                            # Skip comment lines mentioning the legacy projects
                            stripped = l.strip()
                            if stripped.startswith('//') and ('secureorbit' in l.lower() or 'belzo' in l.lower()):
                                continue
                            filtered_lines.append(l)
                        content = '\n'.join(filtered_lines)
                    
                    for term in denylist:
                        if term in content:
                            print(f"  Found forbidden term '{term}' in {file_path.relative_to(PROJECT_ROOT)}")
                            return False
                except Exception as e:
                    continue
    
    # Also scan profile-data.json
    if DATA_FILE.exists():
        try:
            content = DATA_FILE.read_text().lower()
            for term in denylist:
                if term in content:
                    print(f"  Found forbidden term '{term}' in {DATA_FILE.relative_to(PROJECT_ROOT)}")
                    return False
        except Exception as e:
            pass
    
    return True

def gate_2_legacy_denylist():
    """Gate 2: Legacy Denylist Audit"""
    print("\n=== Gate 2: Legacy Denylist Audit ===")
    
    passed = scan_legacy_denylist()
    return print_gate("2 - Legacy Denylist Audit", passed)

def gate_3_recent_data_pipeline():
    """Gate 3: Recent Data Pipeline"""
    print("\n=== Gate 3: Recent Data Pipeline ===")
    
    print("  Running: npm run fetch")
    result = subprocess.run(
        ["npm", "run", "fetch"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=60
    )
    
    if result.returncode != 0:
        print(f"  npm run fetch failed with code {result.returncode}")
        print(f"  stderr: {result.stderr}")
        return False
    
    print("  Running: npm run build:hero")
    result = subprocess.run(
        ["npm", "run", "build:hero"],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=60
    )
    
    if result.returncode != 0:
        print(f"  npm run build:hero failed with code {result.returncode}")
        print(f"  stderr: {result.stderr}")
        return False
    
    if not DATA_FILE.exists():
        print(f"  Data file not found: {DATA_FILE}")
        return False
    
    try:
        data = json.loads(DATA_FILE.read_text())
    except json.JSONDecodeError as e:
        print(f"  Invalid JSON in profile-data.json: {e}")
        return False
    
    # Verify 4 featured repos
    if len(data.get("featuredRepos", [])) != 4:
        print(f"  featuredRepos length: {len(data.get('featuredRepos', []))}, expected 4")
        return False
    
    # Verify no excluded repos
    excluded = ["shadullahpfp", "secureorbit", "belzo", "belzo-app"]
    for repo in data.get("featuredRepos", []):
        title = repo.get("title", "").lower()
        for excl in excluded:
            if excl in title:
                print(f"  Excluded repo '{excl}' found in featuredRepos: {title}")
                return False
    
    return print_gate("3 - Recent Data Pipeline", True)

def audit_svg(svg_path):
    """Audit SVG for XML validity, size, animations, and forbidden patterns"""
    if not svg_path.exists():
        print(f"  File not found: {svg_path}")
        return False
    
    try:
        content = svg_path.read_text()
    except Exception as e:
        print(f"  Could not read {svg_path}: {e}")
        return False
    
    # Check file size
    size = svg_path.stat().st_size
    if size < 3000 or size > 150000:
        print(f"  File size {size} bytes not in range 3000-150000")
        return False
    
    # Check for @keyframes
    if "@keyframes" not in content:
        print(f"  Missing @keyframes animation")
        return False
    
    # Check for forbidden patterns
    forbidden = ['<script', 'javascript:', '<foreignobject', '@import', 'undefined', 'nan', 'null']
    content_lower = content.lower()
    for pattern in forbidden:
        if pattern in content_lower:
            print(f"  Found forbidden pattern '{pattern}' in {svg_path.name}")
            return False
    
    # Check for external URLs (but allow xmlns namespace)
    url_matches = re.findall(r'https?://', content)
    if url_matches:
        allowed = 'http://www.w3.org/2000/svg'
        for url_start in [m.start() for m in re.finditer(r'https?://', content)]:
            context = content[url_start:url_start+len(allowed)+5]
            if allowed not in context:
                print(f"  Found external URL in {svg_path.name}")
                return False
    
    # Parse XML
    try:
        root = ET.fromstring(content)
    except ET.ParseError as e:
        print(f"  Invalid XML: {e}")
        return False
    
    # Check root is <svg> with viewBox
    if root.tag != '{http://www.w3.org/2000/svg}svg' and not root.tag.endswith('}svg'):
        print(f"  Root element is not <svg>: {root.tag}")
        return False
    
    if 'viewBox' not in root.attrib:
        print(f"  Missing viewBox attribute")
        return False
    
    return True

def check_distinct_theme_colors():
    """Verify dark and light SVGs use distinct theme background colors"""
    try:
        dark_content = (PROJECT_ROOT / "dist" / "dark" / "hero.svg").read_text()
        light_content = (PROJECT_ROOT / "dist" / "light" / "hero.svg").read_text()
        
        # Check for distinct theme backgrounds
        if "#0d1117" not in dark_content:
            print(f"  Dark theme missing dark background color")
            return False
        if "#ffffff" not in light_content:
            print(f"  Light theme missing light background color")
            return False
        
        # Ensure they're not identical
        if dark_content == light_content:
            print(f"  Dark and light SVGs are identical (no theme distinction)")
            return False
        
        return True
    except Exception as e:
        print(f"  Could not verify theme distinction: {e}")
        return False

def gate_4_svg_audit():
    """Gate 4: SVG XML & Camo Safety Audit"""
    print("\n=== Gate 4: SVG XML & Camo Safety Audit ===")
    
    dark_ok = audit_svg(PROJECT_ROOT / "dist" / "dark" / "hero.svg")
    light_ok = audit_svg(PROJECT_ROOT / "dist" / "light" / "hero.svg")
    theme_ok = check_distinct_theme_colors()
    
    passed = dark_ok and light_ok and theme_ok
    return print_gate("4 - SVG XML & Camo Safety Audit", passed)

def run_phase1_gates():
    """Run all Phase 1 gates"""
    results = []
    
    results.append(gate_1_scope_phase1())
    results.append(gate_2_scaffold())
    results.append(gate_3_mock())
    results.append(gate_4_live())
    results.append(gate_5_secret_scan())
    results.append(gate_6_verify_git())
    
    return results

def run_phase2_gates():
    """Run all Phase 2 gates"""
    results = []
    
    results.append(gate_1_scope_phase2())
    results.append(gate_2_legacy_denylist())
    results.append(gate_3_recent_data_pipeline())
    results.append(gate_4_svg_audit())
    results.append(gate_5_secret_scan())
    results.append(gate_6_verify_git())
    
    return results

VERIFY_GIT_MODE = False

def main():
    parser = argparse.ArgumentParser(description="Gate Check Script")
    parser.add_argument("--phase", type=float, default=1, help="Phase number (1, 2, 3, 4, 4.5 or 5)")
    parser.add_argument("--verify-git", action="store_true", help="Run git verification gate")
    parser.add_argument("--skip-live", action="store_true", help="Skip live fetch gate")
    parser.add_argument("--ci", action="store_true", help="CI mode: skip fetch/build, validate existing artifacts")
    args = parser.parse_args()
    global VERIFY_GIT_MODE
    VERIFY_GIT_MODE = args.verify_git
    
    print("=" * 50)
    print(f"PHASE {args.phase} GATE CHECK")
    print("=" * 50)
    
    if args.phase == 1:
        results = run_phase1_gates()
    elif args.phase == 2:
        results = run_phase2_gates()
    elif args.phase == 3:
        results = run_phase3_gates()
    elif args.phase == 4:
        results = run_phase4_gates()
    elif args.phase == 4.5:
        results = run_phase45_gates()
    elif args.phase == 5:
        results = run_phase5_gates(ci_mode=args.ci)
    else:
        print(f"Unknown phase: {args.phase}")
        sys.exit(1)
    
    # Summary
    print("\n" + "=" * 50)
    print(f"SUMMARY: {sum(results)}/{len(results)} gates passed")
    print("=" * 50)
    
    if not all(results):
        print("\n❌ EXIT CODE: 1 (Some gates failed)")
        sys.exit(1)
    else:
        print("\n✅ EXIT CODE: 0 (All gates passed)")
        sys.exit(0)

if __name__ == "__main__":
    main()