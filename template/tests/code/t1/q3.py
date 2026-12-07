def parallel(*rs):
    return 1 / sum(1 / r for r in rs)


print(parallel(30, 30, 30))
print(parallel(30, 60) + 10)
