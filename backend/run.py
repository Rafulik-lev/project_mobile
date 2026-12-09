#!/usr/bin/env python3
"""Кроссплатформенный лаунчер проекта."""
import subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def run(cmd: list[str]) -> int:
    print("▶", " ".join(cmd))
    return subprocess.call(cmd, cwd=ROOT)

if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else "up"
    if action == "up":
        sys.exit(run(["docker", "compose", "up", "--build"]))
    elif action == "down":
        sys.exit(run(["docker", "compose", "down"]))
    elif action == "reset":
        run(["docker", "compose", "down", "-v"])
        sys.exit(run(["docker", "compose", "up", "--build"]))
    elif action == "logs":
        sys.exit(run(["docker", "compose", "logs", "-f", "backend"]))
    else:
        print("Usage: python run.py [up|down|reset|logs]")