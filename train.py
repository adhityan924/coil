import csv
import json
from pathlib import Path
from statistics import mean

import numpy as np
from agent import choose, epsilon, learn, save
from evaluate import VALIDATION, games, seeds, summary
from snake_env import Snake

EPISODES = 5750
STARTS = seeds(42, EPISODES)


def train():
    rng = np.random.default_rng(42)
    q = np.zeros((72, 3))
    visits = np.zeros_like(q, dtype=int)
    snapshots = []
    curve = []
    scores, lengths = [], []
    example = None

    def checkpoint(game):
        result = summary(games(q, VALIDATION))
        snapshots.append(dict(game=game, validation=result['mean'], q=q.tolist()))

    checkpoint(0)
    with open('model/episodes.csv', 'w', newline='') as fp:
        log = csv.writer(fp, lineterminator='\n')
        log.writerow(['game', 'seed', 'epsilon', 'apples', 'steps', 'end'])
        for number, seed in enumerate(STARTS, 1):
            env = Snake(seed)
            eps = epsilon(number)
            state = env.state()
            while not env.end:
                action = choose(q, state, rng, eps)
                before = float(q[state, action])
                nxt, reward, done, _ = env.step(action)
                future = 0 if done else float(q[nxt].max())
                learn(q, state, action, reward, nxt, done)
                if example is None and reward == 10 and future > 0 and number > 1000:
                    example = dict(game=number, step=env.steps, state=state, action=action,
                                   before=before, reward=reward, future=future, after=float(q[state, action]))
                visits[state, action] += 1
                state = nxt
            scores.append(env.score)
            lengths.append(env.steps)
            log.writerow([number, seed, eps, env.score, env.steps, env.end])
            if number % 100 == 0 or number == EPISODES:
                curve.append(dict(game=number, epsilon=eps, apples=mean(scores[-100:]), steps=mean(lengths[-100:])))
            if number % 250 == 0:
                checkpoint(number)
    best = max(snapshots, key=lambda p: p['validation'])
    save('model/policy.npy', np.array(best['q']))
    save('model/final.npy', q)
    data = dict(curve=curve, snapshots=snapshots, best=best['game'], visits=visits.tolist(), example=example)
    Path('web/run.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')
    print('Selected', best['game'], best['validation'], 'final', snapshots[-1]['validation'])


if __name__ == '__main__':
    train()
