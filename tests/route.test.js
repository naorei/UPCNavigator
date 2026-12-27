import test from "node:test";
import assert from "node:assert/strict";
import { campus } from "../src/data/campus.js";
import { buildGraph, unreachableFrom } from "../src/graph.js";
import { shortestPath, byRain } from "../src/dijkstra.js";
import { buildDirections, summarizeRoute, metersInRain } from "../src/directions.js";
import { makeLocationItem } from "../src/location.js";

const graph = buildGraph(campus);
const nodeById = new Map(campus.nodes.map((node) => [node.id, node]));
const places = campus.nodes.filter((node) => node.type === "place").map((node) => node.id);

test("the campus is connected", () => {
  assert.deepEqual(unreachableFrom(graph, "admin"), []);
});

test("every pair of places has consistent stats and directions", () => {
  for (const from of places) {
    for (const to of places) {
      if (from === to) continue;
      const shortest = shortestPath(graph, from, to);
      const route = shortestPath(graph, from, to, byRain);
      const stats = summarizeRoute(route, shortest);
      assert.equal(stats.covered + stats.wet, stats.meters);
      assert.ok(metersInRain(route) <= metersInRain(shortest) + 1e-6);

      const { stretches, steps } = buildDirections(
        route, { node: from, label: from }, { node: to, label: to }, nodeById
      );
      const total = stretches.reduce((sum, s) => sum + s.meters, 0);
      assert.ok(Math.abs(total - route.meters) < 1e-6);
      assert.equal(steps[0].kind, "start");
      assert.equal(steps.at(-1).kind, "end");
      assert.ok(steps.every((s) => !/undefined|NaN/.test(`${s.title} ${s.detail}`)));
    }
  }
});

test("directions from any point on campus have no blanks", () => {
  for (const node of campus.nodes) {
    const start = makeLocationItem(campus.nodes, node);
    const end = { node: "library", label: "Library Building", detail: "", floor: null };
    if (start.node === end.node) continue;
    for (const [a, b] of [[start, end], [end, start]]) {
      const { steps } = buildDirections(shortestPath(graph, a.node, b.node, byRain), a, b, nodeById);
      assert.ok(steps.every((s) => !/undefined|NaN/.test(`${s.title} ${s.detail}`)), `${a.node} to ${b.node}`);
    }
  }
});
