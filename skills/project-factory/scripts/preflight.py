#!/usr/bin/env python3
"""Check a git repository before it goes public. Exits 1 if anything needs fixing."""
import argparse
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

SECRETS = {
    "private key": r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "GitHub token": r"\bgh[pousr]_[A-Za-z0-9]{36,}|\bgithub_pat_\w{40,}",
    "AWS key": r"\bAKIA[0-9A-Z]{16}\b",
    "API key": r"\bsk-[A-Za-z0-9_-]{24,}",
    "Google key": r"\bAIza[0-9A-Za-z_-]{35}\b",
    "Slack token": r"\bxox[abprs]-[A-Za-z0-9-]{10,}",
    "password in code": r"(?i)\b(?:password|secret|api_?key)\b[\"']?\s*[:=]\s*[\"'][^\"'\s]{8,}[\"']",
}
HOME = r"[A-Za-z]:[\\/]+Users[\\/]+\w+|/(?:home|Users)/[a-z]\w+/"
EMAIL = r"\b[\w.+-]+@[\w-]+\.[\w.-]*[A-Za-z]\b"
# Compressed pictures hold short strings that look like addresses by chance; real ones are longer.
BINARY_EMAIL = r"(?i)\b[\w.+-]{3,}@[\w-]{3,}\.(?:com|net|org|edu|gov|io|co|dev|app|es|mx|uk|us|de|fr)\b"
SAFE_EMAIL = re.compile(r"@(?:users\.noreply\.github\.com|(?:[\w-]+\.)*example(?:\.\w+)?|noreply\.\w+)|^(?:git|noreply)@|\.(?:png|jpg|svg|webp)$", re.I)
PRIVATE_NAMES = re.compile(r"(^|/)(\.env(\..+)?|id_[a-z0-9]+|.*\.(pem|pfx|key)|credentials\.json|.*(resume|curriculum|passport).*\.(pdf|docx?))$", re.I)
FONT_LICENSE = re.compile(r"(^|/)OFL[\w.-]*\.txt$")
MAX_BYTES = 5_000_000


def git(root, *args):
    return subprocess.run(["git", "-C", str(root), *args], capture_output=True, check=True).stdout.decode("utf-8", "replace")


def scan_text(name, text, block=(), binary=False):
    """Findings never include a matched secret, only where it is."""
    out = []
    for number, line in enumerate(text.splitlines(), 1):
        where = f"{name}:{number}"
        out += [f"{where}: looks like a {kind}" for kind, rx in SECRETS.items() if re.search(rx, line)]
        if re.search(HOME, line):
            out.append(f"{where}: path to a personal folder")
        # A font's licence names its author, and that line must be kept as it is.
        if not (FONT_LICENSE.search(name) and line.startswith("Copyright")):
            out += [f"{where}: email address" for m in re.findall(BINARY_EMAIL if binary else EMAIL, line) if not SAFE_EMAIL.search(m)]
        out += [f"{where}: blocked word" for w in block if w.lower() in line.lower()]
    return out


def readme_links(root, tracked):
    text = (root / "README.md").read_text(encoding="utf-8")
    text = re.sub(r"```.*?```", "", text, flags=re.S)
    for target in re.findall(r"\]\(([^)\s]+)", text):
        path = unquote(target.split("#")[0])
        if path and not re.match(r"[a-z]+:", path) and path.rstrip("/") not in tracked:
            if not any(t.startswith(path.rstrip("/") + "/") for t in tracked):
                yield f"README.md: link to `{path}`, which is not in the repository"


def check(root, block=()):
    tracked = [f for f in git(root, "ls-files", "-z").split("\0") if f]
    if not tracked:
        return ["nothing is tracked by git yet; stage your files first"], 0
    out = []
    if Path(git(root, "rev-parse", "--show-toplevel").strip()).resolve() != root.resolve():
        out.append("this folder is not the top of its own repository")
    if not any(re.match(r"(LICENSE|COPYING)", f, re.I) for f in tracked):
        out.append("no LICENSE file, so nobody else may legally use this")
    if "README.md" in tracked and (root / "README.md").exists():
        out += readme_links(root, set(tracked))
    else:
        out.append("no README.md")
    for name in tracked:
        path = root / name
        if PRIVATE_NAMES.search(name):
            out.append(f"{name}: this kind of file is usually private")
        if not path.is_file():
            continue
        data = path.read_bytes()
        if len(data) > MAX_BYTES:
            out.append(f"{name}: {len(data) // 1_000_000} MB")
        # latin-1 keeps every byte, so paths inside binaries are found too.
        binary = b"\0" in data[:8000]
        out += scan_text(name, data.decode("latin-1" if binary else "utf-8", "replace"), block, binary)
    # Past commits are published as well.
    authors = subprocess.run(["git", "-C", str(root), "log", "--all", "--format=%ae%n%ce"], capture_output=True, text=True).stdout.split()
    try:
        authors.append(git(root, "config", "user.email").strip())
    except subprocess.CalledProcessError:
        pass
    if any(not SAFE_EMAIL.search(e) for e in authors if e):
        out.append("commits show a personal email; use your GitHub noreply address")
    return out, len(tracked)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("folder", type=Path)
    p.add_argument("--block", action="append", default=[], metavar="WORD", help="a name that must not appear; repeatable")
    a = p.parse_args()
    try:
        found, count = check(a.folder, a.block)
    except subprocess.CalledProcessError:
        print(f"{a.folder} is not a git repository")
        return 1
    for line in found:
        print("FIX  " + line)
    print(f"{len(found)} to fix in {count} tracked files. Contents of older commits are not scanned.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
