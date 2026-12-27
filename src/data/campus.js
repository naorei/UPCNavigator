// Samples areas and nodes

export const campus = {
  nodes: [
    { id: "science", name: "Science Building", type: "place", lat: 10.32225, lng: 123.89794 },
    { id: "ccc", name: "Cebu Cultural Center", type: "place", lat: 10.32251, lng: 123.89920 },
    { id: "as-west", name: "AS West Wing", type: "place", lat: 10.32347, lng: 123.89946 },
    { id: "j1", type: "junction", lat: 10.32190, lng: 123.89850 },
    { id: "j2", type: "junction", lat: 10.32280, lng: 123.89885 }
  ],
  edges: [
    { from: "science", to: "j1" },
    { from: "j1", to: "ccc" },
    { from: "ccc", to: "j2" },
    { from: "j2", to: "as-west" }
  ],
  places: [
    { name: "DCS Office", room: "313", node: "science", floor: "3rd floor" },
    { name: "DCS Office", room: "AS 305", node: "as-west", floor: "3rd floor" }
  ]
};
