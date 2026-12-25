def encode(blocked, across, ahead):
    """Left, forward, right danger bits and apple signs in the snake's frame."""
    mask = 4 * blocked[0] + 2 * blocked[1] + blocked[2]
    return mask * 9 + (1 + across) * 3 + 1 + ahead


def sign(n):
    return (n > 0) - (n < 0)
