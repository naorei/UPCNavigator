// Everything that touches Leaflet. L comes from the script tag in index.html.

const CAMPUS_CENTER = [10.32263, 123.89878];
const HALO_STYLE = { weight: 11, color: "#ffffff", opacity: 0.92, lineCap: "round", lineJoin: "round" };
const COVERED_STYLE = { weight: 6, color: "#0b5a3e", lineCap: "round", lineJoin: "round" };
const RAIN_STYLE = { weight: 6, color: "#1f6fd6", dashArray: "1 11", lineCap: "round" };
const SHORTEST_STYLE = { weight: 6, color: "#0b5a3e", lineCap: "round", lineJoin: "round" };
const HIGHLIGHT_STYLE = { weight: 15, color: "#f2b632", opacity: 0.85, lineCap: "round", lineJoin: "round" };
const WALKWAY_OVERLAY_STYLE = { weight: 7, color: "#16a34a", opacity: 0.38, lineCap: "round" };

let map;
let haloLayer;
let routeLayer;
let markersLayer;
let highlightLayer;
let areaLayer;
let walkwayLayer;
let meLayer; // the blue dot for the user's location
let campusBounds;

export function initMap(elementId) {
  map = L.map(elementId, { zoomSnap: 0.25, zoomControl: true }).setView(CAMPUS_CENTER, 18);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
}

export function addAreaButtons(areas, onTap) {
  if (areaLayer) areaLayer.remove();
  const markers = [];
  for (const area of areas) {
    const icon = L.divIcon({ className: "area-button", html: area.label, iconSize: null });
    const marker = L.marker([area.lat, area.lng], { icon: icon, title: area.name })
      .on("click", () => onTap(area));
    markers.push(marker);
  }
  areaLayer = L.featureGroup(markers).addTo(map);
  campusBounds = areaLayer.getBounds();
  map.fitBounds(campusBounds, { padding: [66, 34] });
}

export function setLabelsVisible(visible) {
  if (!areaLayer || !map) return;
  if (visible) {
    if (!map.hasLayer(areaLayer)) areaLayer.addTo(map);
  } else {
    areaLayer.remove();
  }
}

export function initCoveredOverlay(nodes, edges) {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const lines = [];
  for (const edge of edges) {
    if (edge.covered !== true) continue;
    const from = nodeById.get(edge.from);
    const to = nodeById.get(edge.to);
    if (!from || !to) continue;
    lines.push(L.polyline([[from.lat, from.lng], [to.lat, to.lng]], WALKWAY_OVERLAY_STYLE));
  }
  walkwayLayer = L.layerGroup(lines);
}

export function setCoveredOverlay(visible) {
  if (!walkwayLayer || !map) return;
  if (visible) {
    if (!map.hasLayer(walkwayLayer)) walkwayLayer.addTo(map);
  } else {
    walkwayLayer.remove();
  }
}

export function fitCampus() {
  if (!map || !campusBounds) return;
  map.invalidateSize({ pan: false });
  map.fitBounds(campusBounds, { padding: [66, 34] });
}

export function refreshMapSize() {
  if (map) map.invalidateSize({ pan: false });
}

// Shows a blue dot, with a circle for how far off the position could be.
export function showMe(position) {
  if (meLayer) meLayer.remove();
  const latLng = [position.lat, position.lng];
  meLayer = L.layerGroup([
    L.circle(latLng, { radius: position.accuracy, stroke: false, fillColor: "#1f6fd6", fillOpacity: 0.15, interactive: false }),
    L.circleMarker(latLng, { radius: 8, color: "#fff", weight: 3, fillColor: "#1f6fd6", fillOpacity: 1, interactive: false })
  ]).addTo(map);
  if (!map.getBounds().contains(latLng)) map.panTo(latLng);
}

export function clearRoute() {
  if (haloLayer) { haloLayer.remove(); haloLayer = null; }
  if (routeLayer) { routeLayer.remove(); routeLayer = null; }
  if (markersLayer) { markersLayer.remove(); markersLayer = null; }
  clearHighlight();
}

export function clearHighlight() {
  if (highlightLayer) { highlightLayer.remove(); highlightLayer = null; }
}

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

function routeMidpoint(points) {
  if (points.length === 1) return [points[0].lat, points[0].lng];
  const segLengths = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const len = Math.hypot(points[i].lat - points[i - 1].lat, points[i].lng - points[i - 1].lng);
    segLengths.push(len);
    total += len;
  }
  let target = total / 2;
  for (let i = 0; i < segLengths.length; i++) {
    if (target <= segLengths[i] || i === segLengths.length - 1) {
      const t = segLengths[i] > 0 ? target / segLengths[i] : 0;
      return [
        points[i].lat + (points[i + 1].lat - points[i].lat) * t,
        points[i].lng + (points[i + 1].lng - points[i].lng) * t
      ];
    }
    target -= segLengths[i];
  }
  return [points[0].lat, points[0].lng];
}

export function drawRoute(points, showCover, meta = {}) {
  clearRoute();
  const toLatLng = (p) => [p.lat, p.lng];
  const latLngs = points.map(toLatLng);
  haloLayer = L.polyline(latLngs, HALO_STYLE).addTo(map);

  const layers = [];
  if (showCover) {
    for (const part of splitByCover(points)) {
      layers.push(L.polyline(part.points.map(toLatLng), part.covered ? COVERED_STYLE : RAIN_STYLE));
    }
  } else {
    layers.push(L.polyline(latLngs, SHORTEST_STYLE));
  }

  routeLayer = L.featureGroup(layers).addTo(map);

  const markerItems = [];
  const startPt = points[0];
  const endPt = points.at(-1);

  const startMarker = L.marker([startPt.lat, startPt.lng], {
    icon: L.divIcon({ className: "route-pin route-pin-start", html: "A", iconSize: null }),
    zIndexOffset: 600
  });
  if (meta.startLabel) startMarker.bindTooltip(meta.startLabel, { direction: "top", offset: [0, -14] });
  markerItems.push(startMarker);

  const endMarker = L.marker([endPt.lat, endPt.lng], {
    icon: L.divIcon({ className: "route-pin route-pin-end", html: "B", iconSize: null }),
    zIndexOffset: 650
  });
  if (meta.endLabel) endMarker.bindTooltip(meta.endLabel, { direction: "bottom", offset: [0, 14] });
  markerItems.push(endMarker);

  if (meta.pillText && points.length >= 2) {
    const mid = routeMidpoint(points);
    const pillEl = document.createElement("div");
    pillEl.className = "route-midpoint-pill";
    pillEl.textContent = meta.pillText;
    markerItems.push(
      L.marker(mid, {
        icon: L.divIcon({ className: "", html: pillEl.outerHTML, iconSize: null }),
        interactive: false,
        zIndexOffset: 500
      })
    );
  }

  markersLayer = L.featureGroup(markerItems).addTo(map);
  map.invalidateSize({ pan: false });
  map.fitBounds(routeLayer.getBounds(), { padding: [72, 56], maxZoom: 19 }); // 72 clears the buttons at the sides
}

export function focusSegment(points) {
  clearHighlight();
  if (!points || points.length === 0 || !map) return;
  if (points.length === 1) {
    highlightLayer = L.circleMarker([points[0].lat, points[0].lng], {
      radius: 16,
      color: "#f2b632",
      weight: 4,
      fillColor: "#f2b632",
      fillOpacity: 0.25
    }).addTo(map);
    map.setView([points[0].lat, points[0].lng], Math.max(map.getZoom(), 18.5), { animate: true });
    return;
  }
  highlightLayer = L.polyline(points.map((p) => [p.lat, p.lng]), HIGHLIGHT_STYLE).addTo(map);
  if (routeLayer) routeLayer.bringToFront();
  if (markersLayer) markersLayer.eachLayer((l) => l.bringToFront && l.bringToFront());
  map.fitBounds(highlightLayer.getBounds(), { padding: [68, 68], maxZoom: 19, animate: true });
}
