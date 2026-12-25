import numpy as np


def epsilon(game):
    return max(0.01, 1.0 - 0.99 * (game - 1) / 4999)


def choose(q, state, rng, eps):
    if eps and rng.random() < eps:
        return int(rng.integers(3))
    return int(q[state].argmax())


def learn(q, state, action, reward, nxt, done):
    target = reward if done else reward + 0.9 * q[nxt].max()
    q[state, action] += 0.2 * (target - q[state, action])


def save(path, q):
    np.save(path, q, allow_pickle=False)


def load(path):
    q = np.load(path, allow_pickle=False)
    if q.shape != (72, 3) or q.dtype != np.float64 or not np.isfinite(q).all():
        raise ValueError('Expected a finite float64 table with 72 rows and 3 actions')
    return q
