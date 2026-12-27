// Connects the page to the graph and search code.
import { campus } from "./data/campus.js";
import { buildGraph } from "./graph.js";
import { shortestPath } from "./dijkstra.js";
import { buildSearchList, findPlaces } from "./search.js";
import { initMap, drawRoute, clearRoute } from "./map.js";

const WALKING_METERS_PER_MINUTE = 80;

const graph = buildGraph(campus);
const searchList = buildSearchList(campus);
const nodeById = new Map(campus.nodes.map((node) => [node.id, node]));
const result = document.getElementById("result");

function closeLists() {
  for (const list of document.querySelectorAll(".results")) list.replaceChildren();
}

// Turns a text box into a search box. box.chosen is the item the user picked,
// or null if they haven't picked one yet.
function setUpSearchBox(id) {
  const input = document.getElementById(id);
  const results = document.getElementById(`${id}-results`);
  const box = { chosen: null };

  function makeRow(item) {
    const detail = document.createElement("small");
    detail.textContent = item.detail;
    const button = document.createElement("button");
    button.type = "button";
    button.append(item.label, detail);
    button.addEventListener("click", () => {
      box.chosen = item;
      input.value = item.detail ? `${item.label}, ${item.detail}` : item.label;
      results.replaceChildren();
    });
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

const startBox = setUpSearchBox("start");
const endBox = setUpSearchBox("end");
initMap("map");

// Tapping anywhere outside a search box closes its list.
document.addEventListener("click", (event) => {
  if (!event.target.closest(".search")) closeLists();
});

document.getElementById("route-form").addEventListener("submit", (event) => {
  event.preventDefault();
  closeLists();
  if (startBox.chosen && endBox.chosen) {
    showRoute(startBox.chosen, endBox.chosen);
  } else {
    result.textContent = "Type in each box, then pick a place from its list.";
  }
});
