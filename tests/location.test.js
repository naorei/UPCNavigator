import test from "node:test";
import assert from "node:assert/strict";
import { campus } from "../src/data/campus.js";
import { nearestNode } from "../src/graph.js";
import { makeLocationItem } from "../src/location.js";

test("nearestNode finds the closest node", () => {
  const nodes = [{ id: "far", lat: 10.33, lng: 123.9 }, { id: "near", lat: 10.3221, lng: 123.898 }];
  assert.equal(nearestNode(nodes, { lat: 10.322, lng: 123.898 }).id, "near");
});

test("standing on any node on campus starts the route at that node", () => {
  for (const node of campus.nodes) assert.equal(makeLocationItem(campus.nodes, node).node, node.id);
});

test("the From box names the closest place, even when the start is a junction", () => {
  const junction = campus.nodes.find((node) => node.id === "j-science");
  const item = makeLocationItem(campus.nodes, junction);
  assert.equal(item.node, "j-science");
  assert.equal(item.detail, "near Science Building");
});

test("a position far from campus gives null", () => {
  assert.equal(makeLocationItem(campus.nodes, { lat: 10.3157, lng: 123.8854 }), null);
});
