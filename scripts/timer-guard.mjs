/**
 * Finds timers that a component leaves running after it is removed.
 *
 * When such a timer ends after the test page has closed, Vitest fails the whole
 * run with "window is not defined", although every test passed. That depends on
 * timing, so it looks random. This makes it fail every time, in the right test.
 */
const KINDS = [
  ["setTimeout", "clearTimeout"],
  ["setInterval", "clearInterval"]
];

/**
 * Timers in other libraries that Lumen cannot stop, and that are safe. Read
 * what the timer does before you add one: it must not use the page or React.
 */
const SAFE = [
  // vaul (Drawer) only calls `onAnimationEnd`, if the product passes one.
  { delay: 500, startedBy: /\bonChange\b.*\/node_modules\/vaul\// },
  // jsdom, the test page itself, stops its own timers when the page closes.
  { startedBy: /\/node_modules\/jsdom\// }
];

/** The code that started a timer, nearest first. */
function frames({ stack }) {
  return stack
    .split("\n")
    .slice(1)
    .map((line) => line.trim().replaceAll("\\", "/"))
    .filter((line) => !/timer-guard|node:internal/.test(line));
}

function describe({ set, delay, error }) {
  const lines = frames(error);
  const own = lines.find((line) => /\/src\//.test(line) && !/node_modules|\.test\./.test(line));
  return `${set}, ${delay} ms, ${own ?? lines[0] ?? "unknown"}`;
}

const isSafe = ({ delay, error }) =>
  SAFE.some(
    (item) => (item.delay ?? delay) === delay && item.startedBy.test(frames(error)[0] ?? "")
  );

/** Replaces the timer functions of `target`, and returns a list of what still runs. */
export function trackTimers(target = globalThis) {
  const running = new Map();
  const { setTimeout: wait } = target;
  for (const [set, clear] of KINDS) {
    const start = target[set];
    const stop = target[clear];
    target[set] = Object.assign((callback, delay, ...args) => {
      const timer = start(
        (...values) => {
          if (set === "setTimeout") running.delete(timer);
          callback(...values);
        },
        delay,
        ...args
      );
      running.set(timer, { set, delay: delay ?? 0, error: new Error() });
      return timer;
    }, start);
    target[clear] = (timer) => {
      running.delete(timer);
      stop(timer);
    };
  }
  return async function leftoverTimers() {
    // Libraries often finish their own cleanup in a timer without a delay.
    await new Promise((resolve) => wait(resolve, 0));
    const found = [...running.values()].filter((timer) => !isSafe(timer)).map(describe);
    running.clear();
    return found;
  };
}

/** Call once in a Vitest setup file, with Testing Library's `cleanup`. */
export function guardTimers(afterEach, cleanup) {
  const leftoverTimers = trackTimers();
  afterEach(async () => {
    cleanup();
    const found = await leftoverTimers();
    if (found.length)
      throw new Error(
        `Timers still run after the component was removed. Clear them when it unmounts:\n${found.join("\n")}`
      );
  });
}
