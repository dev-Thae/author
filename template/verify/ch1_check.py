"""Chapter 1 — recompute every number the chapter prints, and run the listing it prints."""
from fractions import Fraction as F
from itertools import product
from helpers import check, done, printed, run_py


def series(*rs):
    return sum(rs)


def parallel(*rs):
    return 1 / sum(F(1) / r for r in rs)   # exact fractions: no rounding in the checks


r1 = lambda x: round(float(x), 1)
r2 = lambda x: round(float(x), 2)

# Example 1.1: 2 + 4 + 6 on 24 V
Req = series(2, 4, 6); I = F(24, Req)
check("Ex 1.1 Req = 12, I = 2", (Req, I), (12, 2))
check("Ex 1.1 voltages 4, 8, 12 add up to 24", ([I * r for r in (2, 4, 6)], sum(I * r for r in (2, 4, 6))), ([4, 8, 12], 24))

# QC 1.1: 100 + 220 on 9 V
check("QC 1.1 320 Ω, 0.028 A = 28.1 mA", (series(100, 220), round(float(F(9, 320)), 3), r1(F(9, 320) * 1000)), (320, 0.028, 28.1))

# Example 1.2: 6 ∥ 3 on 12 V
check("Ex 1.2 Req = 2", parallel(6, 3), 2)
check("Ex 1.2 product over sum 18 / 9", (6 * 3, 6 + 3), (18, 9))
check("Ex 1.2 currents 2, 4, total 6 = 12 / 2", (F(12, 6), F(12, 3), F(12, 6) + F(12, 3), 12 / parallel(6, 3)), (2, 4, 6, 6))
check("Mistake box: 1/6 + 1/3 = 1/2", F(1, 6) + F(1, 3), F(1, 2))

# QC 1.2: n equal resistors
check("QC 1.2 R/n for n = 1..10", [parallel(*[F(7)] * n) for n in range(1, 11)], [F(7, n) for n in range(1, 11)])
check("QC 1.2 four 100 Ω -> 25 Ω", parallel(100, 100, 100, 100), 25)

# Example 1.3: 4 + (12 ∥ 6) on 24 V
p = parallel(12, 6); Req = series(4, p); I = F(24, Req); Vp = I * p
check("Ex 1.3 12 ∥ 6 = 72 / 18 = 4", (p, 12 * 6, 12 + 6), (4, 72, 18))
check("Ex 1.3 Req = 8, I = 3, Vp = 12", (Req, I, Vp), (8, 3, 12))
check("Ex 1.3 I2 = 1, I3 = 2, sum = I", (Vp / 12, Vp / 6, Vp / 12 + Vp / 6), (1, 2, 3))

# Listing 1.1: run the printed program; the text says it prints 12, 2.0 and 8.0
check("Listing 1.1 output", run_py("ch1/req.py").split(), ["12", "2.0", "8.0"])

# Exercises
check("Ex 1.1 (exercise) 30 Ω, 0.4 A, 4 V", (series(5, 10, 15), F(12, 30), F(12, 30) * 10), (30, F(2, 5), 4))
check("Ex 1.2 (exercise) 20 ∥ 30 = 12", (parallel(20, 30), 20 * 30, 20 + 30), (12, 600, 50))
check("Ex 1.3 (exercise) four 8 Ω = 2", parallel(8, 8, 8, 8), 2)
check("Ex 1.4 (exercise) 0.6 + 0.4 = 1.0 A, Req = 6", (F(6, 10), F(6, 15), F(6, 10) + F(6, 15), parallel(10, 15), 6 / (F(6, 10) + F(6, 15))), (F(3, 5), F(2, 5), 1, 6, 6))
p = parallel(6, 3); Req = series(2, p, 1); I = F(10, Req)
check("Ex 1.5 (exercise) 5 Ω, 2 A, 4 V, 0.67 A and 1.33 A", (Req, I, I * p, r2(I * p / 6), r2(I * p / 3)), (5, 2, 4, 0.67, 1.33))


# Ex 1.6: every value that one, two or three 10 Ω resistors can make in series–parallel networks
def values(n):
    if n == 1:
        return {F(10)}
    out = set()
    for k in range(1, n):
        for a, b in product(values(k), values(n - k)):
            out |= {a + b, a * b / (a + b)}
    return out


check("Ex 1.6 one or two resistors: 10, 20, 5 only", (values(1), values(2)), ({10}, {20, 5}))
check("Ex 1.6 three resistors can make 15", 15 in values(3), True)
check("Ex 1.6 10 + (10 ∥ 10) = 15", series(10, parallel(10, 10)), 15)

# the text prints these numbers
printed(1, "18 / 9 = 2 Ω", "72 / 18 = 4 Ω", "24 / 8 = 3 A", "9 / 320 = 0.028 A = 28.1 mA", "`12`, `2.0` and `8.0`")

done("Chapter 1")
