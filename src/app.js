// Connects the page to the graph, search and map code.
import { campus } from "./data/campus.js";
import { buildGraph } from "./graph.js";
import { shortestPath } from "./dijkstra.js";
import { buildSearchList, findPlaces } from "./search.js";
import { groupItems } from "./areas.js";
import { openPanel, closePanel } from "./panel.js";
import { initMap, addAreaButtons, drawRoute, clearRoute } from "./map.js";

const WALKING_METERS_PER_MINUTE = 80;

const graph = buildGraph(campus);
const searchList = buildSearchList(campus);
const nodeById = new Map(campus.nodes.map((node) => [node.id, node]));
const result = document.getElementById("result");

function closeLists() {
  for (const list of document.querySelectorAll(".results")) list.replaceChildren();
}

// Turns a text box into a search box.
// box.chosen is the item the user picked, or null if they haven't picked one.
// box.choose(item) fills the box. Both the typed list and the map use it.
function setUpSearchBox(id) {
  const input = document.getElementById(id);
  const results = document.getElementById(`${id}-results`);
  const box = { chosen: null, choose: choose };

  function choose(item) {
    box.chosen = item;
    input.value = item.detail ? `${item.label}, ${item.detail}` : item.label;
    results.replaceChildren();
  }

  function makeRow(item) {
    const detail = document.createElement("small");
    detail.textContent = item.detail;
    const button = document.createElement("button");
    button.type = "button";
    button.append(item.label, detail);
    button.addEventListener("click", () => choose(item));
    const row = document.createElement("li");
    row.append(button);
    return row;
  }

  input.addEventListener("input", () => {
    box.chosen = null;
    const matches = findPlaces(searchList, input.value);
    results.replaceChildren(...matches.map(makeRow));
    if (matches.length === 0 && input.value.trim() !== "") {
      const row = document.createElement("li");
      row.className = "empty";
      row.textContent = "No matches";
      results.append(row);
    }
  });

  input.addEventListener("focus", closeLists);
  return box;
}

function showRoute(start, end) {
  const floorNote = end.floor ? ` Go to the ${end.floor.toLowerCase()}.` : "";

  if (start.node === end.node) {
    clearRoute();
    result.textContent = `Same building.${floorNote}`;
    return;
  }

  const route = shortestPath(graph, start.node, end.node);
  if (!route) {
    clearRoute();
    result.textContent = "No route found.";
    return;
  }

  drawRoute(route.path.map((id) => nodeById.get(id)));
  const minutes = Math.ceil(route.meters / WALKING_METERS_PER_MINUTE);
  result.textContent = `${Math.round(route.meters)} m, about ${minutes} min.${floorNote}`;
}

const boxes = { start: setUpSearchBox("start"), end: setUpSearchBox("end") };

initMap("map");
addAreaButtons(campus.areas, (area) => {
  // Fill "From" first, then "To". The user can switch it in the panel.
  const target = boxes.start.chosen ? "end" : "start";
  openPanel(area.name, groupItems(searchList, area), target, (item, box) => boxes[box].choose(item));
});

// Tapping anywhere outside a search box closes its list.
document.addEventListener("click", (event) => {
  if (!event.target.closest(".search")) closeLists();
});

document.getElementById("route-form").addEventListener("submit", (event) => {
  event.preventDefault();
  closeLists();
  closePanel();
  if (boxes.start.chosen && boxes.end.chosen) {
    showRoute(boxes.start.chosen, boxes.end.chosen);
  } else {
    result.textContent = "Pick a place for each box, from its list or from the map.";
  }
});
