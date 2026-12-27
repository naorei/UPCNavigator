// shortestPath(graph, start, end) returns the shortest route:
//   { path: ["science", "j1", "ccc"], meters: 174.3 }
//
// - Returns null if there is no route.
// - If start and end are the same, returns { path: [start], meters: 0 }.

export function shortestPath(graph, start, end) {
  if (!graph.has(start) || !graph.has(end)) return null;

  const best = new Map();
  const previous = new Map();
  const unvisited = new Set(graph.keys());

  for (const id of graph.keys()) {
    best.set(id, Infinity);
  }
  best.set(start, 0);

  while (unvisited.size > 0) {
    let current = null;
    for (const id of unvisited) {
      if (current === null || best.get(id) < best.get(current)) {
        current = id;
      }
    }

    if (best.get(current) === Infinity) return null;
    if (current === end) break;
    unvisited.delete(current);

    for (const { to, meters } of graph.get(current)) {
      const distance = best.get(current) + meters;
      if (distance < best.get(to)) {
        best.set(to, distance);
        previous.set(to, current);
      }
    }
  }

  const path = [end];
  while (path[0] !== start) {
    path.unshift(previous.get(path[0]));
  }
  return { path: path, meters: best.get(end) };
}
