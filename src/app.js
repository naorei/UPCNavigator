// Connects the page to the graph, search and map code.
import { campus } from "./data/campus.js";
import { buildGraph } from "./graph.js";
import { shortestPath, byRain } from "./dijkstra.js";
import { buildSearchList, findPlaces } from "./search.js";
import { groupItems } from "./areas.js";
import { openPanel, closePanel } from "./panel.js";
import { getPosition, makeLocationItem } from "./location.js";
import { initMap, addAreaButtons, addLocateButton, showMe, drawRoute, clearRoute } from "./map.js";

const WALKING_METERS_PER_MINUTE = 80;
const POOR_ACCURACY_METERS = 50;

const graph = buildGraph(campus);
const searchList = buildSearchList(campus);
const nodeById = new Map(campus.nodes.map((node) => [node.id, node]));
const result = document.getElementById("result");
const rain = document.getElementById("rain");
const routeKey = document.getElementById("route-key");
let shown = null; // the start and end of the route on the map

function closeLists() {
  for (const list of document.querySelectorAll(".results")) list.replaceChildren();
}

// Turns a text box into a search box.
// box.chosen is the item the user picked, or null if they haven't picked one.
// box.input is the text box itself.
// box.choose(item) fills the box. Both the typed list and the map use it.
function setUpSearchBox(id) {
  const input = document.getElementById(id);
  const results = document.getElementById(`${id}-results`);
  const box = { input: input, chosen: null, choose: choose };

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

// How many meters of a route have no roof.
function metersInRain(route) {
  return route.steps.filter((step) => !step.covered).reduce((sum, step) => sum + step.meters, 0);
}

// The sentence about rain, compared with the shortest route.
function rainNote(route, shortest) {
  const wet = Math.round(metersInRain(route));
  const usual = Math.round(metersInRain(shortest));
  if (wet === 0) return " All of it is covered.";
  if (wet < usual) return ` ${wet} m in the rain, down from ${usual} m on the shortest route.`;
  const same = Math.round(route.meters) === Math.round(shortest.meters);
  return ` ${wet} m in the rain.${same ? " This is also the shortest route." : ""}`;
}

function showRoute(start, end) {
  shown = { start: start, end: end };
  routeKey.hidden = true;
  const floorNote = end.floor ? ` Go to the ${end.floor.toLowerCase()}.` : "";

  if (start.node === end.node) {
    clearRoute();
    result.textContent = (start.isMe || end.isMe ? "You're already there." : "Same building.") + floorNote;
    return;
  }

  const shortest = shortestPath(graph, start.node, end.node);
  const route = rain.checked ? shortestPath(graph, start.node, end.node, byRain) : shortest;
  if (!route) {
    clearRoute();
    result.textContent = "No route found.";
    return;
  }

  const minutes = Math.ceil(route.meters / WALKING_METERS_PER_MINUTE);
  result.textContent = `${Math.round(route.meters)} m, about ${minutes} min.${rain.checked ? rainNote(route, shortest) : ""}${floorNote}`;
  routeKey.hidden = !rain.checked;

  // Draw last. The text above changes how much room the map has.
  const points = [nodeById.get(start.node)];
  for (const step of route.steps) points.push({ ...nodeById.get(step.to), covered: step.covered });
  drawRoute(points, rain.checked);
}

// Switching the rain option updates the route that is already on the map.
rain.addEventListener("change", () => {
  if (shown) showRoute(shown.start, shown.end);
});

const boxes = { start: setUpSearchBox("start"), end: setUpSearchBox("end") };

initMap("map");
addAreaButtons(campus.areas, (area) => {
  // Fill "From" first, then "To". The user can switch it in the panel.
  const target = boxes.start.chosen ? "end" : "start";
  openPanel(area.name, groupItems(searchList, area), target, (item, box) => boxes[box].choose(item));
});

// "My location" fills the From box with the point closest to the user.
const locateButton = addLocateButton(async () => {
  locateButton.disabled = true;
  closePanel();
  result.textContent = "Finding your location...";

  try {
    const position = await getPosition();
    const item = makeLocationItem(campus.nodes, position);
    if (!item) {
      result.textContent = "You seem to be off campus. Type where you'll start instead.";
      return;
    }

    boxes.start.choose(item);
    showMe(position);
    if (boxes.end.chosen) {
      showRoute(item, boxes.end.chosen);
    } else {
      result.textContent = `You're ${item.detail}. Now pick where to go.`;
    }
    if (position.accuracy > POOR_ACCURACY_METERS) {
      result.textContent += ` Your location could be off by ${Math.round(position.accuracy)} m, so check the start.`;
    }
  } catch (error) {
    result.textContent = error.message;
  } finally {
    locateButton.disabled = false;
  }
});

// Swaps From and To. If a route is on the map, it turns around too.
document.getElementById("swap").addEventListener("click", () => {
  const { start, end } = boxes;
  [start.chosen, end.chosen] = [end.chosen, start.chosen];
  [start.input.value, end.input.value] = [end.input.value, start.input.value];
  closeLists();
  if (shown && start.chosen && end.chosen) showRoute(start.chosen, end.chosen);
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
