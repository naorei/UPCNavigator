// The five made-up nodes from the team doc. Shortest route from A to E: A, D, E (80 m).
export const practice = {
  nodes: ["A", "B", "C", "D", "E"].map((id) => ({ id })),
  edges: [
    { from: "A", to: "D", meters: 40 },
    { from: "D", to: "E", meters: 40 },
    { from: "A", to: "B", meters: 50 },
    { from: "B", to: "E", meters: 50 },
    { from: "A", to: "C", meters: 60 },
    { from: "C", to: "E", meters: 60 }
  ]
};
