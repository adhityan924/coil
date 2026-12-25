"""A standalone greedy replay. Space pauses, right steps and R restarts."""
import sys
import pygame as pg
from agent import load
from snake_env import ACTIONS, SIZE, Snake

INK = '#100f20'
TEXT = '#f7f5ff'
LIME = '#c1ff60'
MUTED = '#b2aecb'


def draw(screen, game, q):
    screen.fill(INK)
    def text(value, x, y, size=22, color=TEXT):
        screen.blit(pg.font.Font(None, size).render(str(value), True, color), (x, y))
    def cell(pos, color, inset=2):
        x, y = pos
        pg.draw.rect(screen, color, (18 + x*40 + inset, 18 + y*40 + inset, 40-2*inset, 40-2*inset), border_radius=6)
    for y in range(SIZE):
        for x in range(SIZE):
            cell((x, y), '#27243d', 1)
    if game.apple:
        cell(game.apple, '#ff536b', 5)
    for i, part in enumerate(game.body):
        cell(part, LIME if i == 0 else '#5ada89')
    x, y = game.body[0]
    for offset in (12, 27):
        pg.draw.circle(screen, INK, (18 + x*40 + offset, 34 + y*40), 4)
    text('COIL', 532, 26, 54, LIME)
    text('Trained after game 5,750', 532, 87, 25)
    text(f'Apples  {game.score}      Moves  {game.steps}', 532, 124, 24)
    if game.end:
        text('End: ' + game.end, 532, 202, 36)
        return None
    state = game.state()
    values = q[state]
    action = int(values.argmax())
    text(f'Q row {state:02d}    /    greedy policy', 532, 186, 23, MUTED)
    for i, (label, value) in enumerate(zip(ACTIONS, values)):
        y = 234 + 55*i
        color = INK if i == action else TEXT
        pg.draw.rect(screen, LIME if i == action else '#2b2941', (526, y-10, 255, 46), border_radius=6)
        text(label.upper(), 540, y+3, 24, color)
        text(f'{value:.4f}', 670, y+3, 22, color)
    text('SPACE   Pause    /    R   Restart', 532, 437, 20, MUTED)
    text('Right arrow   Single step', 532, 463, 20, MUTED)
    return action


def main(check):
    pg.display.init()
    pg.font.init()
    screen = pg.display.set_mode((810, 516))
    pg.display.set_caption('Coil / greedy replay')
    clock = pg.time.Clock()
    q = load('model/policy.npy')
    game = Snake(1700)
    paused = False
    while True:
        advance = False
        for event in pg.event.get():
            if event.type == pg.QUIT or (event.type == pg.KEYDOWN and event.key == pg.K_ESCAPE):
                return
            if event.type == pg.KEYDOWN:
                if event.key == pg.K_SPACE:
                    paused = not paused
                if event.key == pg.K_RIGHT:
                    paused = advance = True
                if event.key == pg.K_r:
                    game, paused = Snake(1700), False
        action = draw(screen, game, q)
        pg.display.flip()
        if check and game.end:
            print(game.score, game.steps, game.end)
            return
        if action is not None and (not paused or advance):
            if check:
                assert action == int(q[game.state()].argmax())
            game.step(action)
        clock.tick(0 if check else 7)


if __name__ == '__main__':
    try:
        main('--check' in sys.argv)
    finally:
        pg.quit()
