import test from "node:test";
import assert from "node:assert/strict";
import { campus } from "../src/data/campus.js";
import { buildSearchList, findPlaces } from "../src/search.js";

const list = buildSearchList(campus);
const search = (query) => findPlaces(list, query);

test("a room number finds the room, its building and its floor", () => {
  const [first] = search("313");
  assert.equal(first.label, "313 Department of Computer Science (DCS) Office");
  assert.equal(first.detail, "Science Building, 3rd floor");
  assert.equal(first.node, "science");
});

test("a repeated room number shows every building that has it", () => {
  const nodes = search("305").map((item) => item.node);
  assert.ok(nodes.includes("science") && nodes.includes("as-west"));
});

test("words can be in any order", () => {
  assert.equal(search("laboratory 401 science")[0].label, "401 Computer Laboratory");
});

test("spaces, dashes and capitals in room numbers don't matter", () => {
  for (const query of ["AS 305", "as305", "as-305"]) {
    assert.equal(search(query)[0].node, "as-west", query);
    assert.match(search(query)[0].label, /^AS 305/, query);
  }
});

test("nicknames work", () => {
  assert.equal(search("CSB")[0].label, "Science Building");
  assert.equal(search("tic")[0].label, "Technology Innovation Center");
  assert.equal(search("som square")[0].node, "basketball");
});

test("a building comes before the rooms inside it", () => {
  assert.equal(search("library")[0].label, "Library Building");
  assert.equal(search("science")[0].label, "Science Building");
});

test("empty and unknown searches return nothing", () => {
  assert.deepEqual(search("   "), []);
  assert.deepEqual(search("zzz"), []);
});
