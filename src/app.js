// Connects the enhanced UPCNavigator dashboard to the graph, search, directions, and map code.
import { campus } from "./data/campus.js";
import { buildGraph } from "./graph.js";
import { shortestPath, byRain } from "./dijkstra.js";
import { buildSearchList, findPlaces } from "./search.js";
import { groupItems } from "./areas.js";
import { openPanel, closePanel } from "./panel.js";
import { buildDirections, summarizeRoute, formatEta } from "./directions.js";
import { getPosition, makeLocationItem } from "./location.js";
import {
  initMap,
  addAreaButtons,
  initCoveredOverlay,
  setCoveredOverlay,
  setLabelsVisible,
  fitCampus,
  refreshMapSize,
  showMe,
  drawRoute,
  clearRoute,
  focusSegment,
  clearHighlight
} from "./map.js";

const CAMPUS_LAT = 10.32263;
const CAMPUS_LNG = 123.89878;
const POOR_ACCURACY_METERS = 50;

const graph = buildGraph(campus);
const searchList = buildSearchList(campus);
const nodeById = new Map(campus.nodes.map((node) => [node.id, node]));

const result = document.getElementById("result");
const rain = document.getElementById("rain");
const routeKey = document.getElementById("route-key");
const routeDashboard = document.getElementById("route-dashboard");
const routeActions = document.getElementById("route-actions");
const emptyHint = document.getElementById("empty-hint");
const drawerToggle = document.getElementById("drawer-toggle");
const drawerToggleText = document.getElementById("drawer-toggle-text");
const toastEl = document.getElementById("toast");

const routeTime = document.getElementById("route-time");
const routeDist = document.getElementById("route-dist");
const routeEta = document.getElementById("route-eta");
const routeBadge = document.getElementById("route-badge");
const kpiDistance = document.getElementById("kpi-distance");
const kpiTime = document.getElementById("kpi-time");
const kpiRain = document.getElementById("kpi-rain");
const kpiRainSub = document.getElementById("kpi-rain-sub");
const kpiCovered = document.getElementById("kpi-covered");
const kpiCoveredSub = document.getElementById("kpi-covered-sub");
const shelterBar = document.getElementById("shelter-bar");
const shelterCoveredLabel = document.getElementById("shelter-covered-label");
const shelterRainLabel = document.getElementById("shelter-rain-label");
const comparisonCallout = document.getElementById("comparison-callout");
const floorCallout = document.getElementById("floor-callout");
const directionsHeading = document.getElementById("directions-heading");
const directionsList = document.getElementById("directions-list");
const keyCoveredText = document.getElementById("key-covered-text");
const keyRainText = document.getElementById("key-rain-text");

const navBanner = document.getElementById("nav-banner");
const navStepCounter = document.getElementById("nav-step-counter");
const navProgressFill = document.getElementById("nav-progress-fill");
const navStepIcon = document.getElementById("nav-step-icon");
const navStepTitle = document.getElementById("nav-step-title");
const navStepDetail = document.getElementById("nav-step-detail");
const navPrevBtn = document.getElementById("nav-prev-btn");
const navNextBtn = document.getElementById("nav-next-btn");
const navEndBtn = document.getElementById("nav-end-btn");

const weatherPill = document.getElementById("weather-pill");
const weatherIcon = document.getElementById("weather-icon");
const weatherText = document.getElementById("weather-text");
const shareBtnText = document.getElementById("share-btn-text");
const modeTabs = [...document.querySelectorAll(".mode-tab")];

let shown = null;
let navIndex = -1;
let toastTimer = null;
let liveWeather = null;

const ICONS = {
  umbrella: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9Z"/><path d="M12 12v6.5a2 2 0 0 1-4 0"/></svg>`,
  cloudRain: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M8 19v2M12 17v4M16 19v2"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  cloud: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`,
  bulb: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 10h18M10 10v11"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>`,
  nav: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`
};

function showToast(message, milliseconds = 2400) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, milliseconds);
}

function closeLists() {
  for (const list of document.querySelectorAll(".results")) list.replaceChildren();
}

function syncModeUI() {
  const isRain = rain.checked;
  for (const tab of modeTabs) {
    const active = (tab.dataset.mode === "rain") === isRain;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-pressed", String(active));
  }
  updateWeatherPill();
}

function updateWeatherPill() {
  weatherPill.classList.toggle("is-rain-on", rain.checked);
  if (liveWeather) {
    weatherPill.classList.toggle("is-raining", liveWeather.isRaining);
    weatherIcon.innerHTML = liveWeather.isRaining
      ? ICONS.cloudRain
      : liveWeather.isCloudy
        ? ICONS.cloud
        : ICONS.sun;
    weatherText.textContent = `${liveWeather.label} · ${liveWeather.temp}°C`;
  } else {
    weatherPill.classList.remove("is-raining");
    weatherIcon.innerHTML = ICONS.umbrella;
    weatherText.textContent = rain.checked ? "Rain mode on" : "Rain mode off";
  }
}

async function fetchCampusWeather() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${CAMPUS_LAT}&longitude=${CAMPUS_LNG}&current=temperature_2m,weather_code,precipitation&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return;
    const data = await res.json();
    const cur = data?.current;
    if (!cur || typeof cur.temperature_2m !== "number") return;

    const code = Number(cur.weather_code ?? 0);
    const precip = Number(cur.precipitation ?? 0);
    let label = "Clear";
    let isRaining = precip > 0;
    let isCloudy = false;

    if (code >= 95) { label = "Storm"; isRaining = true; }
    else if (code >= 80) { label = "Showers"; isRaining = true; }
    else if (code >= 61 && code <= 67) { label = code === 61 ? "Light Rain" : "Rain"; isRaining = true; }
    else if (code >= 51 && code <= 57) { label = "Drizzle"; isRaining = true; }
    else if (code === 45 || code === 48) { label = "Foggy"; isCloudy = true; }
    else if (code === 3) { label = "Overcast"; isCloudy = true; }
    else if (code === 2 || code === 1) { label = "Partly Cloudy"; isCloudy = true; }

    liveWeather = { temp: Math.round(cur.temperature_2m), label, isRaining, isCloudy };
    updateWeatherPill();
  } catch {
    // Keep manual rain-mode pill fallback when offline or blocked.
  } finally {
    clearTimeout(timer);
  }
}

function setUpSearchBox(id) {
  const input = document.getElementById(id);
  const sub = document.getElementById(`${id}-sub`);
  const clearBtn = document.querySelector(`[data-clear="${id}"]`);
  const results = document.getElementById(`${id}-results`);
  const box = {
    chosen: null,
    choose,
    clear,
    restore: (item, text) => restore(item, text),
    get text() { return input.value; }
  };

  function syncAffordances() {
    clearBtn.hidden = input.value === "" && !box.chosen;
    if (box.chosen && box.chosen.detail) {
      sub.textContent = box.chosen.detail;
      sub.hidden = false;
    } else if (box.chosen) {
      const node = nodeById.get(box.chosen.node);
      sub.textContent = node ? "Campus building · Ground entrance" : "";
      sub.hidden = !node;
    } else {
      sub.textContent = "";
      sub.hidden = true;
    }
  }

  // Puts back whatever another box held, chosen or only typed.
  function restore(item, text) {
    box.chosen = item;
    input.value = text;
    results.replaceChildren();
    syncAffordances();
  }

  function choose(item) {
    box.chosen = item;
    input.value = item.label;
    results.replaceChildren();
    syncAffordances();
  }

  function clear() {
    box.chosen = null;
    input.value = "";
    results.replaceChildren();
    syncAffordances();
    result.textContent = "";
    hideRouteDashboard();
  }

  function makeRow(item) {
    const label = document.createElement("span");
    label.textContent = item.label;
    const button = document.createElement("button");
    button.type = "button";
    button.append(label);
    if (item.detail) {
      const detail = document.createElement("small");
      detail.textContent = item.detail;
      button.append(detail);
    }
    button.addEventListener("click", () => choose(item));
    const row = document.createElement("li");
    row.setAttribute("role", "option");
    row.append(button);
    return row;
  }

  input.addEventListener("input", () => {
    box.chosen = null;
    syncAffordances();
    const matches = findPlaces(searchList, input.value);
    results.replaceChildren(...matches.map(makeRow));
    if (matches.length === 0 && input.value.trim() !== "") {
      const row = document.createElement("li");
      row.className = "empty";
      row.textContent = "No matching buildings or rooms";
      results.append(row);
    }
  });

  clearBtn.addEventListener("click", () => {
    clear();
    input.focus();
  });

  input.addEventListener("focus", closeLists);
  return box;
}

function hideRouteDashboard() {
  stopNavigation();
  shown = null;
  routeDashboard.hidden = true;
  routeActions.hidden = true;
  drawerToggle.hidden = true;
  emptyHint.hidden = false;
  document.body.classList.remove("has-route", "drawer-collapsed");
  document.body.classList.add("no-route");
  clearRoute();
  history.replaceState(null, "", location.pathname);
}

function renderComparisonCallout(stats, rainChecked) {
  comparisonCallout.replaceChildren();
  comparisonCallout.className = "callout";
  const icon = document.createElement("span");
  icon.className = "callout-icon";
  const body = document.createElement("div");

  if (rainChecked) {
    if (stats.wet === 0) {
      icon.innerHTML = ICONS.shield;
      body.textContent = "Fully sheltered walk! Every meter of this route is under a roof or inside a building.";
    } else if (stats.savedWet > 0) {
      icon.innerHTML = ICONS.bulb;
      body.textContent = `Rain preference active: ${stats.wet} m exposed vs. ${stats.shortestWet} m on the shortest route — saved ${stats.savedWet} m from rain.`;
    } else {
      comparisonCallout.classList.add("callout-neutral");
      icon.innerHTML = ICONS.umbrella;
      body.textContent = `${stats.wet} m exposed to rain. This is already the driest available route between these points.`;
    }
  } else {
    const drier = shortestPath(graph, shown.start.node, shown.end.node, byRain);
    const drierStats = drier ? summarizeRoute(drier, drier) : null;
    if (drierStats && drierStats.wet < stats.wet) {
      comparisonCallout.classList.add("callout-blue");
      icon.innerHTML = ICONS.umbrella;
      const msg = document.createElement("div");
      const saving = stats.wet - drierStats.wet;
      msg.textContent = `Avoid Rain can reduce exposure by ${saving} m (from ${stats.wet} m down to ${drierStats.wet} m).`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "callout-action";
      btn.textContent = "Switch to Rain Route";
      btn.addEventListener("click", () => {
        rain.checked = true;
        syncModeUI();
        showRoute(shown.start, shown.end);
      });
      body.append(msg, btn);
    } else if (stats.wet === 0) {
      icon.innerHTML = ICONS.shield;
      body.textContent = "Bonus: this shortest walk is completely covered.";
    } else {
      comparisonCallout.classList.add("callout-neutral");
      icon.innerHTML = ICONS.bulb;
      body.textContent = `Shortest walking route shown (${stats.covered} m covered, ${stats.wet} m exposed).`;
    }
  }

  comparisonCallout.append(icon, body);
  comparisonCallout.hidden = false;
}

function renderShelterBar(stretches, stats) {
  shelterBar.replaceChildren();
  const total = stretches.reduce((sum, s) => sum + s.meters, 0) || 1;
  for (const s of stretches) {
    const seg = document.createElement("div");
    seg.className = `shelter-seg ${s.covered ? "is-covered" : "is-rain"}`;
    seg.style.width = `${(s.meters / total) * 100}%`;
    seg.title = `${Math.round(s.meters)} m ${s.covered ? "covered" : "in the rain"}`;
    shelterBar.append(seg);
  }
  shelterBar.setAttribute(
    "aria-label",
    `${stats.covered} meters covered (${stats.coveredPct}%), ${stats.wet} meters in the rain (${stats.wetPct}%)`
  );
  shelterCoveredLabel.textContent = `${stats.covered} m Covered (${stats.coveredPct}%)`;
  shelterRainLabel.textContent = `${stats.wet} m In the Rain (${stats.wetPct}%)`;
}

function renderDirections(steps) {
  directionsHeading.textContent = `Step-by-step Directions (${steps.length} steps)`;
  directionsList.replaceChildren();

  steps.forEach((step, idx) => {
    const li = document.createElement("li");
    li.className = "dir-step";
    li.dataset.stepIndex = String(idx);

    const rail = document.createElement("div");
    rail.className = "dir-rail";
    const marker = document.createElement("span");
    marker.className = "dir-marker";

    if (step.kind === "start") {
      marker.classList.add("is-start");
    } else if (step.kind === "end") {
      marker.classList.add("is-end");
      marker.innerHTML = ICONS.pin;
    } else if (step.covered) {
      marker.classList.add("is-covered");
      marker.innerHTML = ICONS.shield;
    } else {
      marker.classList.add("is-rain");
      marker.innerHTML = ICONS.cloudRain;
    }
    rail.append(marker);

    if (idx < steps.length - 1) {
      const nextLine = document.createElement("span");
      nextLine.className = "dir-line";
      const lineStep = step.kind === "stretch" ? step : steps[idx + 1];
      if (lineStep && lineStep.kind === "stretch") {
        nextLine.classList.add(lineStep.covered ? "is-covered" : "is-rain");
      }
      rail.append(nextLine);
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dir-btn";

    const titleSpan = document.createElement("span");
    titleSpan.className = "dir-title";
    titleSpan.textContent = step.title;

    const metaSpan = document.createElement("span");
    metaSpan.className = "dir-meta";
    metaSpan.textContent = step.detail;

    if (step.kind === "stretch") {
      const tag = document.createElement("span");
      tag.className = `dir-tag ${step.covered ? "is-covered" : "is-rain"}`;
      tag.textContent = step.covered ? "Covered" : "Rain";
      titleSpan.append(" ", tag);
    }

    btn.append(titleSpan, metaSpan);
    btn.addEventListener("click", () => {
      setActiveStep(idx);
      focusSegment(step.points);
    });

    li.append(rail, btn);
    directionsList.append(li);
  });
}

function setActiveStep(index) {
  for (const li of directionsList.children) {
    li.classList.toggle("is-active", Number(li.dataset.stepIndex) === index);
  }
}

function placeName(item) {
  if (item.isMe) return `${item.label}, ${item.detail}`;
  const node = nodeById.get(item.node);
  return item.detail ? `${item.label}, ${node.name}` : item.label;
}

function statusBadge(stats, rainChecked) {
  if (stats.wet === 0) return ["All Covered", "is-all-dry"];
  if (!rainChecked) return ["Shortest Walk", "is-shortest"];
  if (stats.savedWet > 0) return ["Rain-Avoided", ""];
  return ["Driest Available", "is-exposed"];
}

function renderDashboard(route, shortest, start, end) {
  const stats = summarizeRoute(route, shortest);
  const { stretches, steps } = buildDirections(route, start, end, nodeById);
  const timeText = `${stats.minutes} min`;

  routeTime.textContent = timeText;
  routeDist.textContent = `${stats.meters} m`;
  routeEta.textContent = `Arrive about ${formatEta(stats.minutes)} if you leave now`;

  const [badgeText, badgeClass] = statusBadge(stats, rain.checked);
  routeBadge.textContent = badgeText;
  routeBadge.className = `status-badge ${badgeClass}`;

  kpiDistance.textContent = `${stats.meters} m`;
  kpiTime.textContent = timeText;
  kpiRain.textContent = `${stats.wet} m`;
  kpiRainSub.textContent = `in the rain (${stats.wetPct}%)`;
  kpiCovered.textContent = `${stats.covered} m`;
  kpiCoveredSub.textContent = `covered (${stats.coveredPct}%)`;

  renderShelterBar(stretches, stats);
  renderComparisonCallout(stats, rain.checked);

  floorCallout.replaceChildren();
  floorCallout.hidden = !end.floor;
  if (end.floor) {
    const icon = document.createElement("span");
    icon.className = "callout-icon";
    icon.innerHTML = ICONS.layers;
    const text = document.createElement("div");
    text.textContent = `${end.label} is on the ${end.floor.toLowerCase()} of the ${nodeById.get(end.node).name}.`;
    floorCallout.append(icon, text);
  }

  renderDirections(steps);
  keyCoveredText.textContent = "Covered walkway";
  keyRainText.textContent = "In the rain";
  routeKey.hidden = false;

  shown.steps = steps;
  shown.summary = `${placeName(start)} to ${placeName(end)}: ${stats.meters} m, about ${timeText}, ${stats.wet} m in the rain.`;
  return stats;
}

// The address bar holds the route, so reloading or sharing brings it back.
function routeParams(start, end) {
  const params = new URLSearchParams();
  for (const [key, item] of [["from", start], ["to", end]]) {
    // A link can't hold "My location", so it uses the closest place instead.
    if (item.isMe) {
      params.set(key, item.nearestPlace);
      continue;
    }
    params.set(key, item.node);
    if (item.detail) {
      params.set(`${key}Room`, item.label);
      if (item.floor) params.set(`${key}Floor`, item.floor);
    }
  }
  if (rain.checked) params.set("rain", "1");
  return params;
}

function itemFromParams(params, key) {
  const node = params.get(key);
  const room = params.get(`${key}Room`);
  const floor = params.get(`${key}Floor`);
  return searchList.find((item) =>
    item.node === node &&
    (room ? item.label === room && item.floor === floor && item.detail !== "" : item.detail === "")
  );
}

function showRoute(start, end) {
  stopNavigation();
  result.textContent = "";

  if (start.node === end.node) {
    hideRouteDashboard();
    const floorNote = end.floor ? ` Go to the ${end.floor.toLowerCase()}.` : "";
    result.textContent = (start.isMe || end.isMe ? "You're already there." : "Same building.") + floorNote;
    return;
  }

  const shortest = shortestPath(graph, start.node, end.node);
  const route = rain.checked ? shortestPath(graph, start.node, end.node, byRain) : shortest;
  if (!route) {
    hideRouteDashboard();
    result.textContent = "No route found.";
    return;
  }

  shown = { start, end };
  const stats = renderDashboard(route, shortest, start, end);

  routeDashboard.hidden = false;
  routeActions.hidden = false;
  drawerToggle.hidden = false;
  emptyHint.hidden = true;
  setDrawer(false);
  document.body.classList.add("has-route");
  document.body.classList.remove("no-route");
  history.replaceState(null, "", `?${routeParams(start, end)}`);

  // Draw last. The dashboard changes how much room the map has.
  const points = [nodeById.get(start.node)];
  for (const step of route.steps) points.push({ ...nodeById.get(step.to), covered: step.covered });
  drawRoute(points, true, {
    startLabel: placeName(start),
    endLabel: placeName(end),
    pillText: `${stats.minutes} min · ${stats.meters} m`
  });

  // On phones, bring the summary into view below the form.
  if (window.matchMedia("(max-width: 759px)").matches) {
    const scroller = document.getElementById("sidebar-scroll");
    scroller.scrollTop += routeDashboard.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 8;
  }
}

function setDrawer(collapsed) {
  document.body.classList.toggle("drawer-collapsed", collapsed);
  drawerToggle.setAttribute("aria-expanded", String(!collapsed));
  drawerToggleText.textContent = collapsed ? "Show route details" : "Hide route details";
}

function renderNavStep() {
  const steps = shown.steps;
  const step = steps[navIndex];
  navStepCounter.textContent = `Step ${navIndex + 1} of ${steps.length}`;
  navProgressFill.style.width = `${(navIndex / (steps.length - 1)) * 100}%`;
  navStepIcon.innerHTML =
    step.kind === "end" ? ICONS.pin
      : step.kind === "start" ? ICONS.nav
        : step.covered ? ICONS.shield : ICONS.cloudRain;
  navStepTitle.textContent = step.title;
  navStepDetail.textContent = step.detail;
  navPrevBtn.disabled = navIndex === 0;
  navNextBtn.textContent = navIndex === steps.length - 1 ? "Finish" : "Next step";
  setActiveStep(navIndex);
  focusSegment(step.points);
}

function startNavigation() {
  if (!shown) return;
  navIndex = 0;
  closePanel();
  setDrawer(false);
  document.body.classList.add("navigating");
  navBanner.hidden = false;
  document.getElementById("sidebar-scroll").scrollTop = 0;
  refreshMapSize();
  renderNavStep();
}

function stopNavigation() {
  if (navIndex === -1) return;
  navIndex = -1;
  navBanner.hidden = true;
  document.body.classList.remove("navigating");
  setActiveStep(-1);
  clearHighlight();
  refreshMapSize();
}

// The clipboard API needs https or localhost, so keep an older fallback.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}

async function shareRoute() {
  if (!shown) return;
  const copied = await copyText(`${shown.summary}\n${location.href}`);
  showToast(copied ? "Route copied" : "Couldn't copy. Use the address bar.");
  if (!copied) return;
  shareBtnText.textContent = "Copied";
  setTimeout(() => { shareBtnText.textContent = "Share"; }, 1600);
}

// Swaps the two boxes. A route on the map is redrawn the other way.
function swapBoxes() {
  const start = [boxes.start.chosen, boxes.start.text];
  const end = [boxes.end.chosen, boxes.end.text];
  const hadRoute = shown !== null;
  boxes.start.restore(...end);
  boxes.end.restore(...start);
  if (hadRoute && boxes.start.chosen && boxes.end.chosen) {
    showRoute(boxes.start.chosen, boxes.end.chosen);
  }
}

function openArea(area, target) {
  openPanel(area.name, groupItems(searchList, area), target, (item, box) => {
    boxes[box].choose(item);
    // A pick that changes the route on the map redraws it.
    if (shown && boxes.start.chosen && boxes.end.chosen) {
      showRoute(boxes.start.chosen, boxes.end.chosen);
    }
  });
}

const boxes = { start: setUpSearchBox("start"), end: setUpSearchBox("end") };

function setRain(on) {
  rain.checked = on;
  syncModeUI();
  if (shown) showRoute(shown.start, shown.end);
}

rain.addEventListener("change", () => setRain(rain.checked));
weatherPill.addEventListener("click", () => {
  setRain(!rain.checked);
  showToast(rain.checked ? "Avoid the rain is on" : "Avoid the rain is off");
});
for (const tab of modeTabs) {
  tab.addEventListener("click", () => setRain(tab.dataset.mode === "rain"));
}

initMap("map");
addAreaButtons(campus.areas, (area) => {
  // Fill "From" first, then "To". The user can switch it in the panel.
  openArea(area, boxes.start.chosen ? "end" : "start");
});
initCoveredOverlay(campus.nodes, campus.edges);

document.getElementById("swap-btn").addEventListener("click", swapBoxes);
document.getElementById("reverse-btn").addEventListener("click", swapBoxes);
document.getElementById("share-btn").addEventListener("click", shareRoute);
document.getElementById("start-nav-btn").addEventListener("click", startNavigation);
document.getElementById("rooms-btn").addEventListener("click", (event) => {
  if (!shown) return;
  event.stopPropagation();
  const area = campus.areas.find((a) => a.nodes.includes(shown.end.node));
  if (area) openArea(area, "end");
  else showToast("No room list for this place");
});

navEndBtn.addEventListener("click", stopNavigation);
navPrevBtn.addEventListener("click", () => {
  if (navIndex > 0) {
    navIndex -= 1;
    renderNavStep();
  }
});
navNextBtn.addEventListener("click", () => {
  if (navIndex < shown.steps.length - 1) {
    navIndex += 1;
    renderNavStep();
  } else {
    stopNavigation();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") stopNavigation();
});

drawerToggle.addEventListener("click", () => {
  setDrawer(!document.body.classList.contains("drawer-collapsed"));
  refreshMapSize();
});

document.getElementById("fit-campus-btn").addEventListener("click", fitCampus);

// "My location" fills the From box with the point closest to the user.
const locateButton = document.getElementById("locate-btn");
locateButton.addEventListener("click", async () => {
  locateButton.disabled = true;
  closePanel();
  showToast("Finding your location...", 15000);

  try {
    const position = await getPosition();
    const item = makeLocationItem(campus.nodes, position);
    if (!item) {
      showToast("You seem to be off campus. Type where you'll start instead.", 5000);
      return;
    }

    boxes.start.choose(item);
    showMe(position);
    if (boxes.end.chosen) showRoute(item, boxes.end.chosen);
    if (position.accuracy > POOR_ACCURACY_METERS) {
      showToast(`Your location could be off by ${Math.round(position.accuracy)} m, so check the start.`, 5000);
    } else {
      showToast(`You're ${item.detail}.${boxes.end.chosen ? "" : " Now pick where to go."}`, 4000);
    }
  } catch (error) {
    showToast(error.message, 6000);
  } finally {
    locateButton.disabled = false;
  }
});

function setUpMapToggle(id, apply) {
  const button = document.getElementById(id);
  button.addEventListener("click", () => {
    const on = !button.classList.contains("is-active");
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-pressed", String(on));
    apply(on);
  });
}
setUpMapToggle("toggle-labels-btn", setLabelsVisible);
setUpMapToggle("toggle-walkways-btn", setCoveredOverlay);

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
    hideRouteDashboard();
    result.textContent = "Pick a place for each box, from its list or from the map.";
  }
});

// Restore a shared or reloaded route.
const params = new URLSearchParams(location.search);
const sharedStart = itemFromParams(params, "from");
const sharedEnd = itemFromParams(params, "to");
rain.checked = params.has("rain") ? params.get("rain") === "1" : rain.checked;
syncModeUI();
if (sharedStart && sharedEnd) {
  boxes.start.choose(sharedStart);
  boxes.end.choose(sharedEnd);
  showRoute(sharedStart, sharedEnd);
}
fetchCampusWeather();
