"""Shared helpers for the check scripts: check() compares a computed value with the value the book prints.

Every chapter has verify/chN_check.py. It recomputes every number the chapter prints (worked examples,
quick checks, exercise answers, figure data) and runs every program the chapter prints.
Run from anywhere:  python3 verify/ch1_check.py   (exit code 1 on the first failed chapter)
"""
import json, numbers, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HERE = ROOT / "verify"
OUT = HERE / "out"            # generated data the build reads (program output, query results)
_fails = []
_count = [0]


def close(a, b, tol):
    if isinstance(a, (list, tuple)) and isinstance(b, (list, tuple)):
        return len(a) == len(b) and all(close(x, y, tol) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(close(a[k], b[k], tol) for k in a)
    if tol and isinstance(a, numbers.Real) and isinstance(b, numbers.Real) and not isinstance(a, bool):
        return abs(a - b) <= tol
    return a == b


def check(name, got, want, tol=0):
    """tol = largest allowed difference, e.g. 0.005 when the book rounds to two decimals."""
    _count[0] += 1
    ok = close(got, want, tol)
    print(("OK   " if ok else "FAIL ") + name + ("" if ok else f"\n     got  {got!r}\n     want {want!r}"))
    if not ok:
        _fails.append(name)


def done(title):
    print(f"\n{title}: {_count[0] - len(_fails)}/{_count[0]} checks passed")
    if _fails:
        sys.exit(1)


def run_py(rel):
    """Run verify/<rel> with this Python (isolated mode) and return its stdout."""
    return subprocess.run([sys.executable, "-I", str(HERE / rel)], capture_output=True, text=True, check=True).stdout


def save(key, value):
    """Store a result for the build (verify/out/results.json), e.g. program output a chapter prints."""
    OUT.mkdir(exist_ok=True)
    path = OUT / "results.json"
    data = json.loads(path.read_text()) if path.exists() else {}
    data[key] = value
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False))


def printed(chapter, *snippets):
    """Check that content/ch<chapter>.js prints each snippet, so the text and the check cannot drift apart."""
    text = (ROOT / "content" / f"ch{chapter}.js").read_text(encoding="utf8")
    for s in snippets:
        check(f"ch{chapter} prints {s!r}", s in text, True)
