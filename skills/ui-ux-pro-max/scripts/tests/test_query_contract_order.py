"""The Query Contract must give one search order for a component bug in a known stack."""
import unittest
from pathlib import Path

ROOT = next(
    (
        p for p in Path(__file__).resolve().parents
        if (p / "src/ui-ux-pro-max/templates/base/skill-content.md").exists()
    ),
    None,
)
FILES = (
    [
        ROOT / "src/ui-ux-pro-max/templates/base/skill-content.md",
        ROOT / ".claude" / "skills" / "ui-ux-pro-max" / "SKILL.md",
    ]
    if ROOT is not None
    else [Path(__file__).resolve().parents[2] / "SKILL.md"]
)
RULE = (
    "For a component bug in a known stack, run the `--domain` search "
    "from item 2 first, then `--stack` for implementation details."
)


class QueryContractOrderTest(unittest.TestCase):
    def test_component_bug_in_known_stack_runs_domain_first(self):
        for path in FILES:
            text = path.read_text(encoding="utf-8")
            self.assertIn(RULE, text, str(path))
            self.assertNotIn(
                "add a separate domain search only for a distinct design concern",
                text,
                str(path),
            )
