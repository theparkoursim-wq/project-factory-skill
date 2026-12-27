import json
import random
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent / "skills" / "project-factory"
sys.path.insert(0, str(SKILL / "scripts"))
import deal  # noqa: E402
import preflight  # noqa: E402

DECK = json.loads(deal.DECK.read_text(encoding="utf-8"))


class Deal(unittest.TestCase):
    def test_every_direction_is_readable_and_complete(self):
        self.assertEqual(len({d["id"] for d in DECK}), len(DECK))
        for d in DECK:
            self.assertEqual(set(d), set(DECK[0]))
            self.assertGreaterEqual(deal.contrast(d["ink"], d["ground"]), 7, d["id"])
            self.assertGreaterEqual(deal.contrast(d["accent"], d["ground"]), 4.5, d["id"])

    def test_known_contrast(self):
        self.assertAlmostEqual(deal.contrast("#000000", "#FFFFFF"), 21)

    def test_repeats_stay_apart(self):
        used, rng = [], random.Random(3)
        for _ in range(200):
            d = deal.deal(DECK, used, rng)["id"]
            self.assertNotIn(d, used[-(len(DECK) // 2):])
            used.append(d)


class Preflight(unittest.TestCase):
    def repo(self, files, email="1+me@users.noreply.github.com"):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name).resolve()
        for name, text in files.items():
            (root / name).parent.mkdir(parents=True, exist_ok=True)
            (root / name).write_text(text, encoding="utf-8")
        for args in (["init", "-q"], ["config", "user.email", email], ["add", "-A"]):
            subprocess.run(["git", "-C", str(root), *args], check=True, capture_output=True)
        return root

    def test_clean_repo_passes(self):
        root = self.repo({"LICENSE": "MIT", "README.md": "[a](docs/) [b](x.py) [c](https://a.example)", "docs/i": "", "x.py": "git@github.com"})
        self.assertEqual(preflight.check(root)[0], [])

    def test_each_problem_is_found_and_secrets_are_not_printed(self):
        token = "ghp_" + "a" * 36
        root = self.repo({
            "README.md": "[gone](missing.md)",
            "a.txt": f"{token}\nC:" + "\\Users\\someone\\x\nperson" + "@mail.com\nAcme Corp",
            ".env": "X=1",
        }, email="person" + "@mail.com")
        found = "\n".join(preflight.check(root, ["acme"])[0])
        for part in ("LICENSE", "missing.md", "a.txt:1: looks like a GitHub token", "a.txt:2: path", "a.txt:3: email",
                     "a.txt:4: blocked", ".env: this kind", "commits show"):
            self.assertIn(part, found)
        self.assertNotIn(token, found)

    def test_picture_bytes_are_not_addresses_but_real_ones_are_found(self):
        noise, real = "x" + "@b3.kQ", "person" + "@mail.com"
        self.assertEqual(preflight.scan_text("a.webp", noise, binary=True), [])
        self.assertEqual(len(preflight.scan_text("a.webp", real, binary=True)), 1)
        self.assertEqual(len(preflight.scan_text("a.txt", noise)), 1)

    def test_only_the_author_line_of_a_font_licence_may_have_an_address(self):
        line = "Copyright (c) 2010, A Designer (person" + "@mail.com)"
        self.assertEqual(preflight.scan_text("assets/OFL-Font.txt", line), [])
        self.assertEqual(len(preflight.scan_text("README.md", line)), 1)
        self.assertEqual(len(preflight.scan_text("assets/OFL-Font.txt", "Write to person" + "@mail.com")), 1)


if __name__ == "__main__":
    unittest.main()
