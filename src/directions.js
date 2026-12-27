// Computes walking statistics, shelter stretches, and turn-by-turn steps
// directly from the graph route and campus node coordinates.

export const WALKING_METERS_PER_MINUTE = 80;

const COMPASS_LABELS = [
  "north",
  "northeast",
  "east",
  "southeast",
  "south",
  "southwest",
  "west",
  "northwest"
];

export function bearingDegrees(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const dLng = rad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(rad(b.lat));
  const x =
    Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) -
    Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(dLng);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

export function compassDirection(degrees) {
  const idx = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return COMPASS_LABELS[idx];
}

function signedAngleDelta(fromDeg, toDeg) {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

export function metersInRain(route) {
  return route.steps
    .filter((step) => !step.covered)
    .reduce((sum, step) => sum + step.meters, 0);
}

export function formatEta(minutes, now = new Date()) {
  const arrival = new Date(now.getTime() + minutes * 60_000);
  return arrival.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function summarizeRoute(route, shortest) {
  const total = route.meters;
  const rawWet = metersInRain(route);
  const rawCovered = Math.max(0, total - rawWet);

  const meters = Math.round(total);
  const wet = Math.round(rawWet);
  const covered = Math.max(0, meters - wet);

  const coveredPct = total > 0 ? Math.round((rawCovered / total) * 100) : 0;
  const wetPct = total > 0 ? 100 - coveredPct : 0;

  const shortestWet = Math.round(metersInRain(shortest));
  const shortestMeters = Math.round(shortest.meters);
  const savedWet = shortestWet - wet;
  const minutes = Math.max(1, Math.ceil(total / WALKING_METERS_PER_MINUTE));

  return {
    meters,
    wet,
    covered,
    coveredPct,
    wetPct,
    shortestWet,
    shortestMeters,
    savedWet,
    minutes
  };
}

// A new stretch starts where the path turns at least this much. Legs shorter
// than MIN_TURN_LEG are too small to count as a turn on their own.
const TURN_DEGREES = 50;
const MIN_TURN_LEG = 10;

// Groups consecutive edges into readable stretches. A stretch ends where the
// shelter state changes or the path turns.
export function splitStretches(route, nodeById) {
  const stretches = [];
  const lastIdx = route.path.length - 1;

  for (let i = 0; i < route.steps.length; i++) {
    const step = route.steps[i];
    const fromNode = nodeById.get(route.path[i]);
    const toNode = nodeById.get(route.path[i + 1]);
    const current = stretches.at(-1);

    const heading = step.meters >= MIN_TURN_LEG ? bearingDegrees(fromNode, toNode) : null;
    const turned =
      heading !== null &&
      current?.heading != null &&
      Math.abs(signedAngleDelta(current.heading, heading)) >= TURN_DEGREES;

    if (current && current.covered === step.covered && !turned) {
      current.meters += step.meters;
      current.points.push(toNode);
      current.endNode = toNode;
      current.heading = heading ?? current.heading;
    } else {
      stretches.push({
        covered: step.covered,
        meters: step.meters,
        points: [fromNode, toNode],
        startNode: fromNode,
        endNode: toNode,
        heading: heading,
        landmarks: []
      });
    }

    const active = stretches.at(-1);
    const stepEndIdx = i + 1;
    if (
      stepEndIdx < lastIdx &&
      toNode.type === "place" &&
      toNode.name &&
      !active.landmarks.includes(toNode.name)
    ) {
      active.landmarks.push(toNode.name);
    }
  }

  for (const s of stretches) {
    s.bearing = bearingDegrees(s.startNode, s.endNode);
    s.direction = compassDirection(s.bearing);
  }
  return stretches;
}

function movementPhrase(stretch, prevStretch, isFirst, isLast) {
  const dir = stretch.direction;
  const rounded = Math.round(stretch.meters);
  const coverWord = stretch.covered ? "covered walkway" : "open path";

  if (isLast && rounded <= 26 && stretch.covered && stretch.endNode.name) {
    return `Enter ${stretch.endNode.name} under cover`;
  }
  if (isFirst && rounded <= 26 && stretch.covered && stretch.startNode.name) {
    return `Exit ${stretch.startNode.name} via covered walkway`;
  }
  if (!prevStretch) {
    return `Head ${dir} along ${coverWord}`;
  }

  const delta = signedAngleDelta(prevStretch.bearing, stretch.bearing);
  if (delta >= 50 && delta < 135) {
    return `Turn right and walk ${dir} along ${coverWord}`;
  }
  if (delta > 25 && delta < 50) {
    return `Bear right (${dir}) along ${coverWord}`;
  }
  if (delta <= -50 && delta > -135) {
    return `Turn left and walk ${dir} along ${coverWord}`;
  }
  if (delta < -25 && delta > -50) {
    return `Bear left (${dir}) along ${coverWord}`;
  }
  if (Math.abs(delta) >= 135) {
    return `Turn sharply and walk ${dir} along ${coverWord}`;
  }
  return `Continue ${dir} along ${coverWord}`;
}

export function buildDirections(route, startItem, endItem, nodeById) {
  const stretches = splitStretches(route, nodeById);
  const steps = [];

  const startPlace = nodeById.get(startItem.node);
  const endPlace = nodeById.get(endItem.node);
  // "My location" can sit on a path point, which has no name of its own.
  const labelFor = (item, place) => {
    if (!item.detail) return item.label;
    return `${item.label} (${item.isMe ? item.detail : place.name})`;
  };
  const startLabel = labelFor(startItem, startPlace);
  const endLabel = labelFor(endItem, endPlace);

  steps.push({
    kind: "start",
    title: `Depart ${startLabel}`,
    detail: startItem.floor ? `Start from the ${startItem.floor.toLowerCase()}` : "Starting point",
    covered: null,
    meters: 0,
    points: [startPlace]
  });

  for (let i = 0; i < stretches.length; i++) {
    const s = stretches[i];
    const prev = i > 0 ? stretches[i - 1] : null;
    const isFirst = i === 0;
    const isLast = i === stretches.length - 1;
    const rounded = Math.round(s.meters);

    const metaParts = [`${rounded} m`, s.covered ? "Sheltered" : "Umbrella advised"];
    if (s.landmarks.length > 0) {
      metaParts.push(`Pass ${s.landmarks.slice(0, 2).join(", ")}`);
    }

    steps.push({
      kind: "stretch",
      title: movementPhrase(s, prev, isFirst, isLast),
      detail: metaParts.join(" · "),
      covered: s.covered,
      meters: rounded,
      points: s.points,
      landmarks: s.landmarks
    });
  }

  steps.push({
    kind: "end",
    title: `Arrive at ${endLabel}`,
    detail: endItem.floor ? `Go to the ${endItem.floor.toLowerCase()}` : "Destination reached",
    covered: null,
    meters: 0,
    points: [endPlace]
  });

  return { stretches, steps };
}
