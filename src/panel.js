// The panel that opens when someone taps a building on the map.

const panel = document.getElementById("panel");
const title = document.getElementById("panel-title");
const list = document.getElementById("panel-list");
const filterWrap = document.getElementById("panel-filter-wrap");
const filterInput = document.getElementById("panel-filter");

let currentGroups = null;
let currentOnPick = null;

document.getElementById("panel-close").addEventListener("click", closePanel);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !panel.hidden) closePanel();
});

filterInput.addEventListener("input", () => {
  if (!currentGroups || !currentOnPick) return;
  renderGroups(currentGroups, currentOnPick, filterInput.value.trim().toLowerCase());
});

export function closePanel() {
  panel.hidden = true;
  currentGroups = null;
  currentOnPick = null;
}

function makeButton(item, onPick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = item.label;
  button.addEventListener("click", () => {
    const target = panel.querySelector("input[name=target]:checked").value;
    closePanel();
    onPick(item, target);
  });
  return button;
}

function renderGroups(groups, onPick, query) {
  const match = (item) =>
    !query ||
    item.label.toLowerCase().includes(query) ||
    (item.detail && item.detail.toLowerCase().includes(query));

  const buildingButtons = groups.buildings.filter(match).map((item) => makeButton(item, onPick));

  const sections = [];
  for (const floor of groups.floors) {
    const matchedItems = floor.items.filter(match);
    if (matchedItems.length === 0) continue;

    const section = document.createElement("details");
    if (query) section.open = true;

    const heading = document.createElement("summary");
    const label = document.createElement("span");
    label.textContent = floor.title;
    const badge = document.createElement("span");
    badge.className = "floor-count";
    badge.textContent = `${matchedItems.length}`;
    heading.append(label, badge);

    section.append(heading, ...matchedItems.map((item) => makeButton(item, onPick)));
    sections.push(section);
  }

  if (buildingButtons.length === 0 && sections.length === 0) {
    const empty = document.createElement("p");
    empty.className = "panel-empty";
    empty.textContent = "No rooms match your filter.";
    list.replaceChildren(empty);
    return;
  }

  list.replaceChildren(...buildingButtons, ...sections);
}

export function openPanel(name, groups, target, onPick) {
  title.textContent = name;
  panel.querySelector(`input[value=${target}]`).checked = true;

  currentGroups = groups;
  currentOnPick = onPick;

  const totalRooms = groups.floors.reduce((sum, f) => sum + f.items.length, 0);
  filterInput.value = "";
  filterWrap.hidden = totalRooms < 6;

  renderGroups(groups, onPick, "");
  list.scrollTop = 0;
  panel.hidden = false;
}
