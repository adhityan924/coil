# How the snake learns

The 12 by 12 world contains a snake and an apple. Each game starts with four segments facing east. Every move turns left, continues straight or turns right. A reverse move is impossible. The snake grows after eating. Moving onto its departing tail is legal because the tail moves away on that step.

## 1. Turn the board into a question

A table stores three scores per situation. Each score estimates the discounted future reward for taking one action and then continuing with the best available choices. There are no neural layers.

I chose this state encoding for the project. Rotate the world into the snake's frame. Encode each blocked move with one bit. Use signs for the apple rather than its distance.

```text
mask = 4 × blocked_left + 2 × blocked_straight + blocked_right
across = -1 left, 0 aligned, 1 right
ahead  = -1 behind, 0 level, 1 ahead
row = 9 × mask + 3 × (across + 1) + (ahead + 1)
```

The index ranges from 0 through 71. There are eight danger patterns and nine apple positions. The apple never spawns on the head, so at most 64 rows occur in a live game. The training run reached all 64. The table has 72 × 3 = 216 float64 entries, or 1,728 bytes of numerical data before the NumPy file header.

![Row 08 with the three action scores and its progression through training](docs/table.jpg)

The first board in the browser uses seed 1700. The snake starts at (6, 6). The apple is at (9, 10). Facing east makes south its right. All turns are open, so this maps to row 8. The same row also covers apples much further away.

## 2. Choose an action

Start the table at zero. At game number g, beginning at 1, use exploration probability

```text
epsilon = max(0.01, 1 - 0.99 × (g - 1) / 4999)
```

With this probability pick a uniform random action, even if it is dangerous. Otherwise take the largest score. Ties prefer left, then straight, then right. This means a greedy zero table is different from a random player. The Python agent uses NumPy's default random generator seeded with 42. Evaluation sets exploration to zero for the learned player.

## 3. Learn from one decision

Eating earns +10, a collision earns -10 and other moves earn zero. The training loop changes only the visited cell.

```text
target = reward                         if the game ended
target = reward + 0.9 × max(Q[next])    otherwise
Q[row, action] += 0.2 × (target - Q[row, action])
```

In training game 1,004, move 7, the snake went straight from row 5 and ate an apple. The old value was 13.0057. The best score on the next row was 8.2283. The target was about 17.4054. Moving 20% of the way toward that target raised the value to 13.8856.

A move with no apple can gain credit too. If the following row has a high score, 90% of it enters the current target. Over many visits the value travels backward from apples to useful earlier turns. A terminal crash has no future value. A step cap at 600 prevents endless loops. This experiment treats the cap as terminal, so it also cuts off future credit.

## 4. Measure learning fairly

The 5,750 training games made 342,010 updates. I recorded the mean of the last 100 games every 100 episodes and again at 5,750. Checkpoints cover the initial table and every 250 games. I compared mean apples on the same 40 validation starts, keeping the earliest checkpoint on ties. Game 5,750 won at 24.7 validation apples.

Seeds follow `(base + i × 2654435761) mod 2^32`. The bases are 42 for training, 12,500 for validation and 25,000 for testing. The three lists are disjoint. Each board uses the same unsigned linear congruential sequence in Python and the browser. Each draw selects a free cell in row-major order. Matched seeds give identical initial boards. Later apples can differ because the two snakes occupy different cells.

The 200 test games per policy used separate starting seeds. The random player used uniform choices. The trained player made no exploratory moves. Neither changed the weights. This describes a single training run, not uncertainty over independent training seeds. The grid, encoding, decay schedule and limits are design choices.

## 5. See a limitation

Compare two boards with an apple ahead and no adjacent danger. One could have a body wall two cells away while the other is open. They share one row and must get the same three scores. The table cannot distinguish those futures. Even on the default replay the snake eventually hits itself after 26 apples.

[During the run](docs/play-mid.jpg) · [At the collision](docs/finish.jpg) · [Play it](https://adhityan924.github.io/coil/web/)

The browser's optional local training uses a separate deterministic action generator with a seed of 42. The replay of a saved Python policy uses the exact saved scores. A local run lives in memory until you refresh. Only the Python run determines the published benchmark.
