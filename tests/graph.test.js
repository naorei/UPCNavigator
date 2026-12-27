import test from "node:test";
import assert from "node:assert/strict";
import { campus } from "../src/data/campus.js";
import { buildGraph, distance, unreachableFrom } from "../src/graph.js";
import { shortestPath, byRain } from "../src/dijkstra.js";
import { practice } from "./practice-graph.js";

test("buildGraph adds each path in both directions", () => {
  const graph = buildGraph(practice);
  assert.ok(graph.get("A").some((n) => n.to === "D" && n.meters === 40));
  assert.ok(graph.get("D").some((n) => n.to === "A" && n.meters === 40));
});

test("buildGraph computes the length when an edge has no meters", () => {
  const nodes = [{ id: "x", lat: 10.322, lng: 123.898 }, { id: "y", lat: 10.323, lng: 123.898 }];
  const graph = buildGraph({ nodes, edges: [{ from: "x", to: "y" }] });
  assert.equal(graph.get("x")[0].meters, distance(nodes[0], nodes[1]));
});

test("shortestPath finds A, D, E on the practice graph", () => {
  const route = shortestPath(buildGraph(practice), "A", "E");
  assert.deepEqual(route.path, ["A", "D", "E"]);
  assert.equal(route.meters, 80);
});

test("shortestPath prefers a longer list of shorter paths", () => {
  const graph = buildGraph({
    nodes: ["A", "B", "C"].map((id) => ({ id })),
    edges: [
      { from: "A", to: "C", meters: 100 },
      { from: "A", to: "B", meters: 30 },
      { from: "B", to: "C", meters: 30 }
    ]
  });
  const route = shortestPath(graph, "A", "C");
  assert.deepEqual(route.path, ["A", "B", "C"]);
  assert.equal(route.meters, 60);
});

test("shortestPath handles the same start and end", () => {
  const route = shortestPath(buildGraph(practice), "A", "A");
  assert.deepEqual(route.path, ["A"]);
  assert.equal(route.meters, 0);
});

test("shortestPath returns null when there is no route", () => {
  const graph = buildGraph({ nodes: [{ id: "A" }, { id: "B" }], edges: [] });
  assert.equal(shortestPath(graph, "A", "B"), null);
});

test("unreachableFrom lists nodes that BFS can't reach", () => {
  const graph = buildGraph({ ...practice, nodes: [...practice.nodes, { id: "Z" }] });
  assert.deepEqual(unreachableFrom(graph, "A"), ["Z"]);
});

test("campus data: every edge and place uses a real node id", () => {
  const ids = new Set(campus.nodes.map((n) => n.id));
  assert.equal(ids.size, campus.nodes.length, "two nodes share an id");
  for (const e of campus.edges) assert.ok(ids.has(e.from) && ids.has(e.to), `bad edge ${e.from} to ${e.to}`);
  for (const p of campus.places) assert.ok(ids.has(p.node), `bad node for ${p.name}`);
});

test("campus data: every node is reachable", () => {
  assert.deepEqual(unreachableFrom(buildGraph(campus), campus.nodes[0].id), []);
});

test("campus data: Management Building 2 to ASX goes through the Undergraduate Building", () => {
  const { path } = shortestPath(buildGraph(campus), "mgmt-2", "asx");
  assert.ok(path.includes("j-undergrad-hall") && path.includes("undergrad"));
});

test("byRain takes a longer covered route, and meters is still its real length", () => {
  const isCovered = (edge) => edge.from === "B" || edge.to === "B";
  const graph = buildGraph({ ...practice, edges: practice.edges.map((edge) => ({ ...edge, covered: isCovered(edge) })) });
  const route = shortestPath(graph, "A", "E", byRain);
  assert.deepEqual(route.path, ["A", "B", "E"]);
  assert.equal(route.meters, 100);
});

test("campus data: avoiding the rain never means more rain", () => {
  const graph = buildGraph(campus);
  const wet = (route) => route.steps.filter((step) => !step.covered).reduce((sum, step) => sum + step.meters, 0);
  const places = campus.nodes.filter((node) => node.type === "place");
  for (const a of places) {
    for (const b of places) {
      const shortest = shortestPath(graph, a.id, b.id);
      const dry = shortestPath(graph, a.id, b.id, byRain);
      assert.ok(wet(dry) <= wet(shortest) + 0.001 && dry.meters >= shortest.meters - 0.001, `${a.id} to ${b.id}`);
    }
  }
});
