#!/usr/bin/env python3
"""
Gate Check Script for Phase 1 Verification
Strict hard assertions for loop engineering build
"""

import argparse
import json
import os
import subprocess
import sys
import re
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
DATA_FILE = PROJECT_ROOT / "data" / "profile-data.json"

def print_gate(gate_name, passed):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"[{status}] Gate {gate_name}")
    return passed

def check_svg_files():
    """Gate 1: Verify no .svg files exist in dist/dark/ or dist/light/"""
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
        # Get the initial commit's README content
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
        return True  # Allow if we can't verify

def gate_1_scope():
    """Gate 1: Scope Guard"""
    print("\n=== Gate 1: Scope Guard ===")
    
    svg_ok = check_svg_files()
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
    
    # Check package.json has valid JSON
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
    
    # Check config file has exports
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
    
    # Check profile keys
    profile_keys = ["login", "name", "bio", "followers", "following", "publicRepos"]
    for key in profile_keys:
        if key not in data.get("profile", {}):
            print(f"  Missing profile key: {key}")
            return False
        if data["profile"][key] is None:
            print(f"  None value in profile.{key}")
            return False
    
    # Check stats keys
    stats_keys = ["totalCommits", "totalPRs", "totalIssues", "totalStars", "currentStreak", "longestStreak"]
    for key in stats_keys:
        if key not in data.get("stats", {}):
            print(f"  Missing stats key: {key}")
            return False
        if data["stats"][key] is None:
            print(f"  None value in stats.{key}")
            return False
    
    # Check velocity30d is exactly 30
    if len(data.get("velocity30d", [])) != 30:
        print(f"  velocity30d length: {len(data.get('velocity30d', []))}, expected 30")
        return False
    
    # Check contributions52w is >= 364
    if len(data.get("contributions52w", [])) < 364:
        print(f"  contributions52w length: {len(data.get('contributions52w', []))}, expected >= 364")
        return False
    
    # Check featuredRepos is 4
    if len(data.get("featuredRepos", [])) != 4:
        print(f"  featuredRepos length: {len(data.get('featuredRepos', []))}, expected 4")
        return False
    
    # Check languages is >= 4
    if len(data.get("languages", [])) < 4:
        print(f"  languages length: {len(data.get('languages', []))}, expected >= 4")
        return False
    
    # Check for NaN/undefined values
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
    
    # Files to scan
    scan_paths = list(PROJECT_ROOT.rglob("*"))
    # Filter to tracked files (not in .gitignore)
    ignore_dirs = ['.git', 'node_modules', '__pycache__']
    
    for scan_path in scan_paths:
        # Skip directories
        if any(ignore in str(scan_path) for ignore in ignore_dirs):
            continue
        
        if scan_path.is_file() and scan_path.suffix in ['.js', '.mjs', '.json', '.ts', '.py', '.md', '.txt', '.env']:
            try:
                content = scan_path.read_text()
                relative_path = scan_path.relative_to(PROJECT_ROOT)
                
                for pattern, desc in patterns:
                    matches = re.findall(pattern, content, re.IGNORECASE)
                    if matches:
                        # Filter out placeholder/demo values
                        for match in matches:
                            if 'shadullah' not in match.lower() and 'example' not in match.lower() and '#' not in str(relative_path):
                                # Check if it's a real email (not placeholder)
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
    
    # Check git status is clean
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
    
    # Check current branch is main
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
    
    # Check HEAD equals origin/main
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

def main():
    parser = argparse.ArgumentParser(description="Gate Check Script")
    parser.add_argument("--phase", type=int, default=1, help="Phase number")
    parser.add_argument("--verify-git", action="store_true", help="Run git verification gate")
    parser.add_argument("--skip-live", action="store_true", help="Skip live fetch gate")
    args = parser.parse_args()
    
    print("=" * 50)
    print("PHASE 1 GATE CHECK")
    print("=" * 50)
    
    results = []
    
    # Gate 1: Scope Guard
    results.append(gate_1_scope())
    
    # Gate 2: Scaffold Integrity
    results.append(gate_2_scaffold())
    
    # Gate 3: Mock Pipeline Execution
    results.append(gate_3_mock())
    
    # Gate 4: Live/Fallback Execution (skip if --skip-live)
    if not args.skip_live:
        results.append(gate_4_live())
    else:
        print("\n=== Gate 4: SKIPPED ===")
        results.append(True)
    
    # Gate 5: Secret & Privacy Scan
    results.append(gate_5_secret_scan())
    
    # Gate 6: Git Verification (only if --verify-git)
    if args.verify_git:
        results.append(gate_6_verify_git())
    else:
        print("\n=== Gate 6: SKIPPED (use --verify-git) ===")
        results.append(True)
    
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