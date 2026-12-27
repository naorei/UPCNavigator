// Everything that touches Leaflet. L comes from the script tag in index.html.

const CAMPUS_CENTER = [10.32263, 123.89878];
const COVERED_STYLE = { weight: 6, color: "#0b5a3e" };
const RAIN_STYLE = { weight: 6, color: "#1f6fd6", dashArray: "1 11" };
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

// Cuts a route into stretches that are all covered or all in the rain.
function splitByCover(points) {
  const parts = [];
  for (let i = 1; i < points.length; i++) {
    const last = parts.at(-1);
    if (last && last.covered === points[i].covered) {
      last.points.push(points[i]);
    } else {
      parts.push({ covered: points[i].covered, points: [points[i - 1], points[i]] });
    }
  }
  return parts;
}

// points is a list of { lat, lng, covered } in walking order.
// covered says whether the path that leads to that point has a roof.
export function drawRoute(points, showCover) {
  clearRoute();
  const toLatLng = (p) => [p.lat, p.lng];
  if (showCover) {
    const lines = splitByCover(points).map((part) =>
      L.polyline(part.points.map(toLatLng), part.covered ? COVERED_STYLE : RAIN_STYLE)
    );
    routeLine = L.featureGroup(lines).addTo(map);
  } else {
    routeLine = L.polyline(points.map(toLatLng), { weight: 6 }).addTo(map);
  }
  map.invalidateSize({ pan: false }); // the map may have shrunk or grown since the last route
  map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });
}
