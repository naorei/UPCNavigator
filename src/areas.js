// Decides what the panel shows when someone taps a building on the map.

// groupItems(searchList, area) sorts an area's search items into:
//   {
//     buildings: [item, ...],                         the buildings themselves
//     floors: [{ title: "3rd floor", items: [...] }]  their rooms, by floor
//   }
export function groupItems(searchList, area) {
  const buildings = [];
  const floors = new Map();

  // If only one place here has rooms, "1st floor" is clear without its name.
  const withRooms = area.nodes.filter((id) => searchList.some((item) => item.node === id && item.detail !== ""));
  const hasOneBuilding = withRooms.length <= 1;

  for (const nodeId of area.nodes) {
    for (const item of searchList) {
      if (item.node !== nodeId) continue;

      // Buildings have no detail line. Rooms do: "Science Building, 3rd floor".
      if (item.detail === "") {
        buildings.push(item);
        continue;
      }

      const title = hasOneBuilding ? item.floor ?? "Other" : item.detail;
      if (!floors.has(title)) floors.set(title, []);
      floors.get(title).push(item);
    }
  }

  return {
    buildings: buildings,
    floors: [...floors].map(([title, items]) => ({ title: title, items: items }))
  };
}

// groupItems(searchList, area) sorts an area's search items into:
//   {
//     buildings: [item, ...],                         the buildings themselves
//     floors: [{ title: "3rd floor", items: [...] }]  their rooms, by floor
//   }
export function groupItems(searchList, area) {
  const buildings = [];
  const floors = new Map();

  // If only one place here has rooms, "1st floor" is clear without its name.
  const withRooms = area.nodes.filter((id) => searchList.some((item) => item.node === id && item.detail !== ""));
  const hasOneBuilding = withRooms.length <= 1;

  for (const nodeId of area.nodes) {
    for (const item of searchList) {
      if (item.node !== nodeId) continue;

      // Buildings have no detail line. Rooms do: "Science Building, 3rd floor".
      if (item.detail === "") {
        buildings.push(item);
        continue;
      }

      const title = hasOneBuilding ? item.floor ?? "Other" : item.detail;
      if (!floors.has(title)) floors.set(title, []);
      floors.get(title).push(item);
    }
  }

  return {
    buildings: buildings,
    floors: [...floors].map(([title, items]) => ({ title: title, items: items }))
  };
}
