// Everything that touches Leaflet. L comes from the script tag in index.html.

const CAMPUS_CENTER = [10.32263, 123.89878];
let map;
let routeLine;

export function initMap(elementId) {
  map = L.map(elementId, { zoomSnap: 0.25 }).setView(CAMPUS_CENTER, 18);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
}

// Adds one button per area and zooms so they all fit.
// onTap gets the area whose button was tapped.
export function addAreaButtons(areas, onTap) {
  for (const area of areas) {
    const icon = L.divIcon({ className: "area-button", html: area.label, iconSize: null });
    L.marker([area.lat, area.lng], { icon: icon, title: area.name })
      .on("click", () => onTap(area))
      .addTo(map);
  }
  map.fitBounds(areas.map((area) => [area.lat, area.lng]), { padding: [36, 24] });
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
