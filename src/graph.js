//Haversine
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

// Make adjacency list
export function buildGraph({ nodes, edges }) {
  const nodeById = new Map();
  const graph = new Map();

  for (const node of nodes) {
    nodeById.set(node.id, node);
    graph.set(node.id, []);
  }

  for (const edge of edges) {
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    const meters = edge.meters ?? distance(from, to);

    graph.get(edge.from).push({ to: edge.to, meters: meters });
    graph.get(edge.to).push({ to: edge.from, meters: meters });
  }

  return graph;
}

export function unreachableFrom(graph, start) {
  // Empty
}
