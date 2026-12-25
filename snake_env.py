from collections import deque
from state import encode, sign

SIZE = 12
LIMIT = 600
ACTIONS = ('Left', 'Straight', 'Right')
DIRS = ((0, -1), (1, 0), (0, 1), (-1, 0))


class Snake:
    def __init__(self, seed):
        self.seed = int(seed)
        self.body = deque([(6, 6), (5, 6), (4, 6), (3, 6)])
        self.heading = 1
        self.steps = self.score = 0
        self.end = ''
        self.apple = self.spawn()

    def spawn(self):
        # The browser uses the same unsigned sequence and row-major list of free cells.
        self.seed = (1664525 * self.seed + 1013904223) % 2**32
        free = SIZE * SIZE - len(self.body)
        k = self.seed * free // 2**32
        occupied = {y * SIZE + x for x, y in self.body}
        for i in sorted(occupied):
            if i <= k:
                k += 1
        return k % SIZE, k // SIZE

    def target(self, action):
        x, y = self.body[0]
        dx, dy = DIRS[(self.heading + action - 1) % 4]
        return x + dx, y + dy

    def collision(self, pos):
        x, y = pos
        if not (0 <= x < SIZE and 0 <= y < SIZE):
            return 'wall'
        if pos != self.body[-1] and pos in self.body:
            return 'body'
        return ''

    def state(self):
        x, y = self.body[0]
        dx, dy = self.apple[0] - x, self.apple[1] - y
        u, v = DIRS[self.heading]
        blocked = [bool(self.collision(self.target(a))) for a in range(3)]
        return encode(blocked, sign(dy * u - dx * v), sign(dx * u + dy * v))

    def step(self, action):
        if self.end or action not in range(3):
            raise ValueError('Expected an active game and an action in 0..2')
        pos = self.target(action)
        self.steps += 1
        self.end = self.collision(pos)
        if self.end:
            return None, -10, True, self.end
        self.heading = (self.heading + action - 1) % 4
        self.body.appendleft(pos)
        ate = pos == self.apple
        if ate:
            self.score += 1
            self.apple = self.spawn() if len(self.body) < SIZE**2 else None
        else:
            self.body.pop()
        if self.apple is None:
            self.end = 'full'
        elif self.steps >= LIMIT:
            self.end = 'limit'
        return (None if self.end else self.state()), 10 if ate else 0, bool(self.end), self.end
