// Everything that touches Leaflet. L comes from the script tag in index.html.

const CAMPUS_CENTER = [10.32263, 123.89878];
let map;
let routeLine;

export function initMap(elementId) {
  map = L.map(elementId).setView(CAMPUS_CENTER, 18);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
}

export function clearRoute() {
  if (routeLine) routeLine.remove();
}

// points is a list of { lat, lng } in walking order.
export function drawRoute(points) {
  clearRoute();
  routeLine = L.polyline(points.map((p) => [p.lat, p.lng]), { weight: 6 }).addTo(map);
  map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });
}
