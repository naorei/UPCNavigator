// Finds buildings and rooms that match what someone types.

const MAX_RESULTS = 8;

// Makes text easy to compare: "Co-Working Space" becomes "co working space".
function normalize(text) {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// buildSearchList(campus) returns one item for every building and room:
//   { label: "401 Computer Laboratory", detail: "Science Building, 4th floor",
//     node: "science", floor: "4th floor", text: "401 computer laboratory ..." }
//
// text holds every word people might search for. Only findPlaces uses it.
export function buildSearchList({ nodes, places }) {
  const list = [];
  const buildings = new Map();

  for (const node of nodes) {
    if (node.type !== "place") continue;
    const allNames = [node.name, ...(node.aliases ?? [])].join(" ");
    buildings.set(node.id, { name: node.name, allNames: allNames });
    list.push({ label: node.name, detail: "", node: node.id, floor: null, text: normalize(allNames) });
  }

  for (const place of places) {
    const building = buildings.get(place.node);
    const room = place.room ?? "";
    const label = place.name.includes(room) ? place.name : `${room} ${place.name}`;
    const roomWithoutSpaces = room.replaceAll(" ", "");
    list.push({
      label: label,
      detail: place.floor ? `${building.name}, ${place.floor}` : building.name,
      node: place.node,
      floor: place.floor,
      text: normalize(`${label} ${roomWithoutSpaces} ${building.allNames}`)
    });
  }

  return list;
}

// findPlaces(list, query) returns up to 8 matching items, best matches first.
// Every typed word has to match, in any order.
export function findPlaces(list, query) {
  const typed = normalize(query);
  if (typed === "") return [];
  const words = typed.split(" ");

  const best = []; // starts with exactly what was typed
  const good = []; // every typed word is the start of a word
  const okay = []; // the letters appear somewhere

  for (const item of list) {
    if (!words.every((word) => item.text.includes(word))) continue;

    if (item.text.startsWith(typed)) {
      best.push(item);
    } else if (words.every((word) => ` ${item.text}`.includes(` ${word}`))) {
      good.push(item);
    } else {
      okay.push(item);
    }
  }

  return [...best, ...good, ...okay].slice(0, MAX_RESULTS);
}
