// The two ways to decide what a step costs. A step is one path between two
// neighboring nodes: { to, meters, covered }.

// Shortest route: a step costs its length.
export function byLength(step) {
  return step.meters;
}

// Avoid the rain: a meter without a roof costs as much as 3 covered meters.
// A higher number means longer detours to stay dry.
const RAIN_PENALTY = 3;

export function byRain(step) {
  return step.covered ? step.meters : step.meters * RAIN_PENALTY;
}

// shortestPath(graph, start, end, costOf) returns the cheapest route:
//   { path: ["science", "j1", "ccc"], meters: 174.3, steps: [{ to: "j1", ... }, ...] }
//
// - costOf is byLength or byRain. Without it, the route is the shortest one.
// - meters is always the real length, even when costOf adds a penalty.
// - Returns null if there is no route.
// - If start and end are the same, path is [start] and meters is 0.
export function shortestPath(graph, start, end, costOf = byLength) {
  if (!graph.has(start) || !graph.has(end)) return null;

  const best = new Map();
  const previous = new Map();
  const unvisited = new Set(graph.keys());

  for (const id of graph.keys()) {
    best.set(id, Infinity);
  }
  best.set(start, 0);

  while (unvisited.size > 0) {
    // Pick the unvisited node that is cheapest to reach from the start.
    let current = null;
    for (const id of unvisited) {
      if (current === null || best.get(id) < best.get(current)) {
        current = id;
      }
    }

    if (best.get(current) === Infinity) return null;
    if (current === end) break;
    unvisited.delete(current);

    // See if going through this node gives its neighbors a cheaper route.
    for (const step of graph.get(current)) {
      const cost = best.get(current) + costOf(step);
      if (cost < best.get(step.to)) {
        best.set(step.to, cost);
        previous.set(step.to, { from: current, step: step });
      }
    }
  }

  // Follow the "came from" links back from the end to the start.
  const path = [end];
  const steps = [];
  let meters = 0;
  while (path[0] !== start) {
    const { from, step } = previous.get(path[0]);
    path.unshift(from);
    steps.unshift(step);
    meters += step.meters;
  }
  return { path: path, meters: meters, steps: steps };
}
