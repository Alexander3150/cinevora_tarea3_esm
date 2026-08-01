export function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

export function randomBetween(
  [minimum, maximum]: readonly [number, number],
  random: () => number
): number {
  return Math.round(minimum + random() * (maximum - minimum));
}

