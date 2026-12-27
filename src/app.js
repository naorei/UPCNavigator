// Connects the page to the graph code.
import { campus } from "./data/campus.js";
import { buildGraph } from "./graph.js";
import { shortestPath } from "./dijkstra.js";
import { initMap, drawRoute } from "./map.js";

const WALKING_METERS_PER_MINUTE = 80;

const startSelect = document.getElementById("start");
const endSelect = document.getElementById("end");
const result = document.getElementById("result");
const nodeById = new Map(campus.nodes.map((node) => [node.id, node]));

for (const node of campus.nodes.filter((n) => n.type === "place")) {
  startSelect.add(new Option(node.name, node.id));
  endSelect.add(new Option(node.name, node.id));
}
endSelect.selectedIndex = endSelect.length - 1;

initMap("map");

document.getElementById("route-form").addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const route = shortestPath(buildGraph(campus), startSelect.value, endSelect.value);
    if (!route) {
      result.textContent = "No route found.";
      return;
    }
    drawRoute(route.path.map((id) => nodeById.get(id)));
    const minutes = Math.ceil(route.meters / WALKING_METERS_PER_MINUTE);
    result.textContent = `${Math.round(route.meters)} m, about ${minutes} min`;
  } catch (error) {
    result.textContent = error.message;
  }
});
