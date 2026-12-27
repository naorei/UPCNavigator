import test from "node:test";
import assert from "node:assert/strict";
import { campus } from "../src/data/campus.js";
import { buildSearchList } from "../src/search.js";
import { groupItems } from "../src/areas.js";

const list = buildSearchList(campus);
const groupsFor = (label) => groupItems(list, campus.areas.find((area) => area.label === label));

test("an area with one building groups its rooms by floor", () => {
  const { buildings, floors } = groupsFor("Science");
  assert.deepEqual(buildings.map((item) => item.label), ["Science Building"]);
  assert.deepEqual(floors.map((floor) => floor.title), [
    "1st floor", "Mezzanine", "2nd floor", "3rd floor", "4th floor", "5th floor", "6th floor"
  ]);
  assert.ok(floors[4].items.some((item) => item.label === "401 Computer Laboratory"));
});

test("an area with several buildings says which building each floor is in", () => {
  const { buildings, floors } = groupsFor("AS");
  assert.deepEqual(buildings.map((item) => item.label), ["AS East Wing", "AS West Wing", "AS Conference Hall", "Cafeteria (AS)"]);
  assert.ok(floors.some((floor) => floor.title === "AS West Wing, 3rd floor"));
  assert.ok(floors.some((floor) => floor.title === "AS East Wing, 3rd floor"));
});

test("a cafeteria next to a building doesn't change how floors are named", () => {
  const { buildings, floors } = groupsFor("TIC");
  assert.ok(buildings.some((item) => item.label === "Cafeteria (TIC)"));
  assert.equal(floors[0].title, "1st floor");
});

test("every room can be reached from exactly one map button", () => {
  for (const place of campus.places) {
    const count = campus.areas.filter((area) => area.nodes.includes(place.node)).length;
    assert.equal(count, 1, `${place.name} (${place.node})`);
  }
});
