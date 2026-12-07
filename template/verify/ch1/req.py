from fractions import Fraction  # @hide


def series(*rs):
    return sum(rs)


def parallel(*rs):
    return 1 / sum(1 / r for r in rs)


print(series(2, 4, 6))
print(parallel(6, 3))
print(series(4, parallel(12, 6)))
assert parallel(Fraction(6), Fraction(3)) == 2  # @hide
