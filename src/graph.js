// Turns the map data into an adjacency list.

// Distance in meters between two points on Earth (haversine formula).
export function distance(a, b) {
  const R = 6371000;
  const rad = (deg) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// nearestNode(nodes, point) returns the node closest to a { lat, lng } point.
export function nearestNode(nodes, point) {
  let closest = null;
  for (const node of nodes) {
    if (closest === null || distance(node, point) < distance(closest, point)) {
      closest = node;
    }
  }
  return closest;
}

// buildGraph({ nodes, edges }) returns a Map from each node id to its neighbors:
//   "j1" -> [{ to: "science", meters: 72.4, covered: false }, ...]
//
// - Every node gets an entry, even if it has no edges.
// - Paths are two-way, so add each edge to both nodes.
// - If an edge already has `meters`, use it. Otherwise use distance().
export function buildGraph({ nodes, edges }) {
  const nodeById = new Map();
  const graph = new Map();

  // Every node starts with an empty list of neighbors.
  for (const node of nodes) {
    nodeById.set(node.id, node);
    graph.set(node.id, []);
  }

  // Paths are two-way, so each edge goes into both nodes' lists.
  for (const edge of edges) {
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    const meters = edge.meters ?? distance(from, to);
    const covered = edge.covered === true;

    graph.get(edge.from).push({ to: edge.to, meters: meters, covered: covered });
    graph.get(edge.to).push({ to: edge.from, meters: meters, covered: covered });
  }

  return graph;
}

// unreachableFrom(graph, start) returns the ids that BFS can't reach from start.
// An empty array means the whole campus is connected.
export function unreachableFrom(graph, start) {
  const visited = new Set([start]);
  const queue = [start];

  while (queue.length > 0) {
    const current = queue.shift();
    for (const { to } of graph.get(current)) {
      if (!visited.has(to)) {
        visited.add(to);
        queue.push(to);
      }
    }
  }

  return [...graph.keys()].filter((id) => !visited.has(id));
}
