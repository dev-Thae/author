"""Self-test 1 — check every number in the questions and the answer key; save the program output it prints."""
from fractions import Fraction as F
from helpers import check, done, run, save

par = lambda *rs: 1 / sum(F(1) / r for r in rs)

# Q1, Q2
check("Q1 current", F(12, 1 + 2 + 3), 2)
check("Q2 12 ∥ 4", (par(12, 4), 12 * 4, 12 + 4), (3, 48, 16))

# Q3: run the printed program; the answer key prints this output
out = run("t1/q3.py")
check("Q3 output", out.split(), ["10.0", "30.0"])
check("Q3 30 ∥ 60 = 1800 / 90 = 20", (par(30, 60), 30 * 60, 30 + 60), (20, 1800, 90))
save("t1_q3", out)

# Q4
p = par(4, 12); Req = 6 + p; I = F(18, Req)
check("Q4 (a) 3 and 9", (p, Req), (3, 9))
check("Q4 (b) 2 A", I, 2)
check("Q4 (c) 6 V, 1.5 A, 0.5 A", (I * p, I * p / 4, I * p / 12), (6, F(3, 2), F(1, 2)))

# Q5
i = F(9, 900); R2 = F(3) / i; R1 = 900 - R2
check("Q5 (a) 0.01 A, 300 Ω, 600 Ω", (i, R2, R1), (F(1, 100), 300, 600))
pl = par(R2, 300); Req = R1 + pl; I = F(9, Req)
check("Q5 (b) 150 Ω, 750 Ω, 0.012 A, 1.8 V", (pl, Req, I, I * pl), (150, 750, F(12, 1000), F(18, 10)))

done("Self-test 1")
