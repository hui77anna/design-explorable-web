"""Build the gallery version from the installed skill's Wind Isle template."""
from argparse import ArgumentParser
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
SKILL = HERE.parents[1] / "skills" / "design-explorable-web"

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("-o", "--output", type=Path, required=True)
    args = parser.parse_args()
    subprocess.run([sys.executable, "-B", SKILL / "scripts/make-islands.py",
                    HERE / "scene.json", "--scene-only", "--view-course", "-o", args.output],
                   check=True)
