"""Shared helpers for the test checks: every answer in the answer keys is recomputed here.

Each test has verify/<name>_check.py (t1_check.py, m1_check.py, …). It recomputes every number in the
questions and the answer key, runs every program a question prints, and saves program output and query
results with save() into verify/out/results.json, which the answer keys print ({t: "out"} and {t: "result"}).
Add the domain checkers a book needs (sorting traces, graph algorithms, truth tables, …) below.
"""
import json, numbers, pathlib, shutil, sqlite3, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).parent
CODE = HERE.parent / "code"
OUT = HERE / "out"
OUT.mkdir(exist_ok=True)

_ok = True


def check(label, got, want, tol=0):
    """Exact by default; tol = largest allowed difference, e.g. 0.005 when the key rounds to two decimals."""
    global _ok
    good = got == want
    if tol and isinstance(got, numbers.Real) and isinstance(want, numbers.Real):
        good = abs(got - want) <= tol
    _ok &= good
    print(f"{'OK ' if good else 'BAD'} {label}: {got}" + ("" if good else f"\n      expected {want}"))


def close(label, got, want, tol=5e-5):
    global _ok
    good = abs(got - want) <= tol
    _ok &= good
    print(f"{'OK ' if good else 'BAD'} {label}: {got:.6f}" + ("" if good else f"\n      expected {want}"))


def done(name):
    print(f"All {name} checks passed." if _ok else f"SOME {name} CHECKS FAILED")
    sys.exit(0 if _ok else 1)


# ---------------------------------------------------------------- running code
# C and C++ use the system compiler if there is one, otherwise zig through uv (no install needed).
ZIG = ["uv", "run", "--no-project", "--with", "ziglang", "python", "-m", "ziglang"]


def compiler(lang):
    for c in (("cc", "gcc", "clang") if lang == "c" else ("c++", "g++", "clang++")):
        if shutil.which(c):
            return [c]
    return ZIG + (["cc"] if lang == "c" else ["c++"])


def run(rel):
    """Run tests/code/<rel> (.py, .c, .cpp) and return stdout."""
    src = CODE / rel
    if src.suffix == ".py":
        return subprocess.run([sys.executable, "-I", str(src)], capture_output=True, text=True, check=True).stdout
    with tempfile.TemporaryDirectory() as d:
        exe = pathlib.Path(d) / "a.out"
        lang = "c" if src.suffix == ".c" else "cpp"
        flags = ["-std=c11"] if lang == "c" else ["-std=c++17"]
        subprocess.run(compiler(lang) + flags + ["-O0", "-w", str(src), "-o", str(exe), "-lm"], check=True, capture_output=True)
        return subprocess.run([str(exe)], capture_output=True, text=True, check=True).stdout


def sql(schema, query):
    """Run tests/code/<query> on a fresh SQLite database built from tests/code/<schema>; return (columns, rows)."""
    con = sqlite3.connect(":memory:")
    con.executescript((CODE / schema).read_text())
    cur = con.execute((CODE / query).read_text())
    return [d[0] for d in cur.description], [list(r) for r in cur.fetchall()]


def save(key, value):
    """Store a program output (string) or query result ({"cols": [...], "rows": [[...]]}) for the answer keys."""
    path = OUT / "results.json"
    data = json.loads(path.read_text()) if path.exists() else {}
    data[key] = value
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False))
