# Coil

**Can a snake learn to play using just 216 numbers?** I built a small reinforcement learning experiment where you can stop the game and inspect every number behind a turn. The snake starts with no preferences. It learns from apples and crashes.

[Play in the browser](https://adhityan924.github.io/coil/web/) · [Training lab](https://adhityan924.github.io/coil/web/#training) · [Inspect the table](https://adhityan924.github.io/coil/web/#table) · [How it learns](MODEL.md)

![A trained snake crossing a pixel landscape with the three candidate actions and their learned scores](docs/arena.jpg)

## Try this in a minute

1. **Predict a turn.** On seed 1700, pause and restart the board. Select **Predict the next move**. The apple is ahead and to the right. Which way will the agent turn?
2. **Look inside its memory.** Open Q row 08. The snake has seen this situation 49,214 times. Its scores are 5.85 for left, 6.94 for straight and 8.35 for right. Right wins.
3. **Rewind training.** In Training, slide to game 0 and select **Watch policy**. Every value is zero. The first action wins ties, so this snake turns left. Try game 5,750 on the same board. The scores now change how it moves.
4. **Run your own experiment.** Choose **Train from zero** to run 5,750 games locally. The browser uses a separate random generator. Its scores can differ from the recorded Python run. Select **Watch policy** to play the local model or **Show Python run** to return to the saved chart.

Choose **Play yourself** for manual control. Left and right are relative to the snake. Use the turn buttons or arrow keys. The up arrow means continue straight. The seed button changes the board. Restart keeps it. You can also try uniform random play.

## What changed after training?

I selected a checkpoint using 40 validation starts and evaluated it once on a different set of 200 starts. Both players got the same seeds. The trained player beat the random player on all 200 pairs.

| Held-out measure | Random | Trained |
| --- | ---: | ---: |
| Mean apples | 0.17 | 24.46 |
| Median apples | 0 | 24 |
| Most apples | 2 | 44 |
| Mean moves | 24.64 | 303.59 |
| Body collisions | 16 | 181 |
| Wall collisions | 184 | 13 |
| Games reaching 600 moves | 0 | 6 |

**The interesting failure is the tail.** The agent knows which adjacent squares are dangerous. It cannot see a corridor closing several moves away. A longer snake can steer into a trap even when the immediate move looks safe. Random play is a basic baseline. This experiment does not establish superiority over pathfinding or other learning algorithms.

![Recorded learning curve, checkpoint selector and matched evaluation](docs/training.jpg)

The last 100 training games averaged 18.45 apples. Those games included exploration and changing scores. The 24.46 result comes from a frozen table on the separate test starts. [See every evaluation game](web/benchmark.json) or [download the training log](model/episodes.csv).

## Reproduce the experiment

Use Python 3.13, NumPy and Pygame. The saved artifacts are included, so playing in the browser needs no setup. Run from this repository root in an isolated Python environment.

```sh
python -m pip install -r requirements.txt
python -m unittest -v
python train.py
python evaluate.py
python render.py
```

- **Desktop replay.** Space pauses, the right arrow advances one move and R restarts. For a display-free check, run `SDL_VIDEODRIVER=dummy python render.py --check`.
- **Browser.** Serve the repository as static files and open `web/` through HTTP. When this folder is linked into the local showcase server, use its existing origin. No bundler or model server is required.
- **Browser engine tests.** With Node 24, run `node --test web/engine.test.mjs`. They compare all 200 saved results against a second implementation of the game.

## Where to read the code

| Question | Source |
| --- | --- |
| When is a cell safe? | [Environment](snake_env.py) and [state encoding](state.py) |
| How does a single number change? | [Agent](agent.py) and [worked example](MODEL.md) |
| How were the seeds separated? | [Training](train.py) and [evaluation](evaluate.py) |
| How do I inspect the weights? | [Saved NumPy table](model/policy.npy) and [browser checkpoints](web/run.json) |
| What runs on my device? | [Browser engine](web/engine.mjs), [pixel renderer](web/art.mjs) and [Pygame replay](render.py) |

[Design and architecture](DESIGN.md) · [Verification](docs/VERIFICATION.md) · [References and font licenses](REFERENCES.md)
