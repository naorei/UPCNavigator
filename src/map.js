// Everything that touches Leaflet. L comes from the script tag in index.html.

const CAMPUS_CENTER = [10.32263, 123.89878];
const COVERED_STYLE = { weight: 6, color: "#0b5a3e" };
const RAIN_STYLE = { weight: 6, color: "#1f6fd6", dashArray: "1 11" };
let map;
let route; // the group that holds the route's lines and labels
let me; // the group that holds the blue dot for the user's location

export function initMap(elementId) {
  map = L.map(elementId, { zoomSnap: 0.25 }).setView(CAMPUS_CENTER, 18);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
  me = L.featureGroup().addTo(map);
  route = L.featureGroup().addTo(map);
}

// Adds the "My location" button to a corner of the map and returns it.
export function addLocateButton(onTap) {
  const button = document.createElement("button");
  button.type = "button";
  button.id = "locate";
  button.textContent = "My location";
  button.addEventListener("click", onTap);

  const control = L.control({ position: "bottomleft" });
  control.onAdd = () => {
    L.DomEvent.disableClickPropagation(button);
    return button;
  };
  control.addTo(map);
  return button;
}

// Shows a blue dot, with a circle for how far off the position could be.
export function showMe(position) {
  me.clearLayers();
  const latLng = [position.lat, position.lng];
  L.circle(latLng, { radius: position.accuracy, stroke: false, fillColor: "#1f6fd6", fillOpacity: 0.15, interactive: false }).addTo(me);
  L.circleMarker(latLng, { radius: 8, color: "#fff", weight: 3, fillColor: "#1f6fd6", fillOpacity: 1, interactive: false }).addTo(me);
  if (!map.getBounds().contains(latLng)) map.panTo(latLng);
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
  route.clearLayers();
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

// Marks one end of the route with a dot and a label above or below it.
// interactive: false lets taps pass through to the building buttons.
function addPin(point, label, side) {
  const position = [point.lat, point.lng];
  L.circleMarker(position, { radius: 7, color: "#111", weight: 3, fillColor: "#fff", fillOpacity: 1, interactive: false }).addTo(route);
  const icon = L.divIcon({ className: `pin ${side}`, html: label, iconSize: null });
  L.marker(position, { icon: icon, interactive: false, keyboard: false, zIndexOffset: 1000 }).addTo(route);
}

// points is a list of { lat, lng, covered } in walking order.
// covered says whether the path that leads to that point has a roof.
export function drawRoute(points, showCover) {
  clearRoute();
  const toLatLng = (p) => [p.lat, p.lng];
  if (showCover) {
    for (const part of splitByCover(points)) {
      L.polyline(part.points.map(toLatLng), part.covered ? COVERED_STYLE : RAIN_STYLE).addTo(route);
    }
  } else {
    L.polyline(points.map(toLatLng), { weight: 6 }).addTo(route);
  }

  // The label of the northern end goes above it and the other goes below,
  // so they never cover each other, even on a very short route.
  const start = points[0];
  const end = points.at(-1);
  const startIsNorth = start.lat >= end.lat;
  addPin(start, "From", startIsNorth ? "above" : "below");
  addPin(end, "To", startIsNorth ? "below" : "above");

  map.invalidateSize({ pan: false }); // the map may have shrunk or grown since the last route
  // Extra room at the bottom keeps the route clear of the My location button.
  map.fitBounds(route.getBounds(), { paddingTopLeft: [44, 56], paddingBottomRight: [44, 96] });
}
