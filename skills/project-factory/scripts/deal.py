#!/usr/bin/env python3
"""Deal a design direction at random, avoiding the ones used most recently."""
import argparse
import json
import random
import sys
from pathlib import Path

DECK = Path(__file__).resolve().parent.parent / "references" / "directions.json"


def luminance(color):
    channels = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def deal(deck, used, rng=random):
    """Skip anything dealt in the last half deck, so repeats are far apart."""
    recent = set(used[-(len(deck) // 2) :])
    return rng.choice([d for d in deck if d["id"] not in recent])


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--history", type=Path, help="JSON file that remembers past deals")
    p.add_argument("--seed", type=int, help="repeatable deal")
    p.add_argument("--list", action="store_true", help="print every direction id")
    a = p.parse_args()
    deck = json.loads(DECK.read_text(encoding="utf-8"))
    if a.list:
        print("\n".join(f"{d['id']:<18} {d['from']}" for d in deck))
        return 0
    used = []
    if a.history and a.history.exists():
        used = json.loads(a.history.read_text(encoding="utf-8"))
    d = deal(deck, used, random.Random(a.seed) if a.seed is not None else random)
    if a.history:
        a.history.parent.mkdir(parents=True, exist_ok=True)
        a.history.write_text(json.dumps(used + [d["id"]]), encoding="utf-8")
    for key, value in d.items():
        print(f"{key:<10} {value}")
    print(f"{'contrast':<10} ink {contrast(d['ink'], d['ground']):.1f}, accent {contrast(d['accent'], d['ground']):.1f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
