from collections import Counter
import json
from pathlib import Path
from statistics import mean, median

import numpy as np
from agent import choose, load
from snake_env import Snake


def seeds(start, count):
    return [(start + i * 2654435761) % 2**32 for i in range(count)]


VALIDATION = seeds(12500, 40)
TEST = seeds(25000, 200)


def games(q, starts, random=False):
    results = []
    for seed in starts:
        env = Snake(seed)
        rng = np.random.default_rng(seed)
        state = env.state()
        while not env.end:
            move = choose(q, state, rng, 1.0 if random else 0.0)
            state, *_ = env.step(move)
        results.append([seed, env.score, env.steps, env.end])
    return results


def summary(rows):
    _, score, steps, end = zip(*rows)
    return dict(mean=mean(score), median=median(score), best=max(score),
                steps=mean(steps), medianSteps=median(steps), endings=dict(Counter(end)))


if __name__ == '__main__':
    q = load('model/policy.npy')
    evidence = {}
    for name, rows in [('random', games(q, TEST, True)), ('greedy', games(q, TEST))]:
        evidence[name] = dict(summary=summary(rows), games=rows)
        print(name, evidence[name]['summary'])
    Path('web/benchmark.json').write_text(json.dumps(evidence) + '\n')
