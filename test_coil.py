from collections import deque
from itertools import product
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import numpy as np

from agent import choose, epsilon, learn, load, save
from evaluate import TEST, VALIDATION, games
from snake_env import LIMIT, Snake
from state import encode
from train import STARTS


class TestCoil(unittest.TestCase):
    def test_encoding(self):
        self.assertEqual({encode(bits, a, b) for bits in product((0, 1), repeat=3)
                          for a, b in product((-1, 0, 1), repeat=2)}, set(range(72)))
        e = Snake(42)
        for i in range(4):
            self.assertEqual(e.state(), 2)
            e.body = deque((11-y, x) for x, y in e.body)
            e.apple = 11-e.apple[1], e.apple[0]
            e.heading = (e.heading+1) % 4

    def test_growth_wall_and_rewards(self):
        e = Snake(42)
        e.apple = (7, 6)
        self.assertEqual(e.step(1)[1:3], (10, False))
        self.assertEqual(len(e.body), 5)
        self.assertNotIn(e.apple, e.body)
        e.apple = (0, 0)
        for _ in range(4):
            self.assertEqual(e.step(1)[1], 0)
        self.assertEqual(e.state() // 9, 2)
        self.assertEqual(e.step(1), (None, -10, True, 'wall'))
        with self.assertRaises(ValueError):
            e.step(1)

    def test_body_and_departing_tail(self):
        e = Snake(42)
        e.body = deque([(2, 2), (1, 2), (1, 3), (2, 3)])
        self.assertEqual(e.step(2)[1], 0)
        e.body.append((3, 3))
        self.assertEqual(e.step(2)[1:], (-10, True, 'body'))

    def test_cap(self):
        e = Snake(42)
        e.steps = LIMIT - 1
        self.assertEqual(e.step(0), (None, 0, True, 'limit'))

    def test_update(self):
        q = np.zeros((72, 3))
        q[10, 0] = 20
        learn(q, 3, 1, -10, 10, True)
        self.assertEqual(q[3, 1], -2)
        self.assertEqual(np.count_nonzero(q), 2)
        learn(q, 4, 1, 0, 10, False)
        self.assertAlmostEqual(q[4, 1], 3.6)
        self.assertEqual(choose(q, 4, None, 0), 1)
        self.assertEqual([epsilon(i) for i in (1, 5750)], [1, .01])
        self.assertTrue(all(epsilon(i) >= epsilon(i+1) for i in range(1, 5750)))

    def test_round_trip(self):
        with TemporaryDirectory() as d:
            p = Path(d) / 'q.npy'
            q = np.arange(216, dtype=float).reshape(72, 3)
            save(p, q)
            np.testing.assert_array_equal(load(p), q)
            save(p, q[:1])
            with self.assertRaises(ValueError):
                load(p)

    def test_held_out(self):
        self.assertEqual(len(set(STARTS + TEST + VALIDATION)), 5990)
        q = load('model/policy.npy')
        original = q.copy()
        def total(rows):
            return sum(r[1] for r in rows)
        self.assertGreater(total(games(q, TEST)), total(games(q, TEST, True)))
        np.testing.assert_array_equal(q, original)
