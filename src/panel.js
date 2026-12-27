// The panel that opens when someone taps a building on the map.

const panel = document.getElementById("panel");
const title = document.getElementById("panel-title");
const list = document.getElementById("panel-list");

document.getElementById("panel-close").addEventListener("click", closePanel);

export function closePanel() {
  panel.hidden = true;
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

// name   - the heading, like "Science Building"
// groups - what groupItems() returns
// target - which box to fill, "start" or "end". The user can switch it.
// onPick - called with the chosen item and the box to fill
export function openPanel(name, groups, target, onPick) {
  title.textContent = name;
  panel.querySelector(`input[value=${target}]`).checked = true;

  const sections = groups.floors.map((floor) => {
    // <details> is a built-in section that opens and closes by itself.
    const section = document.createElement("details");
    const heading = document.createElement("summary");
    heading.textContent = floor.title;
    section.append(heading, ...floor.items.map((item) => makeButton(item, onPick)));
    return section;
  });

  list.replaceChildren(...groups.buildings.map((item) => makeButton(item, onPick)), ...sections);
  list.scrollTop = 0;
  panel.hidden = false;
}
