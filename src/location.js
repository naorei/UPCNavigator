// Finds where the user is, so they don't have to type it.
// The position stays on the device. Nothing is sent or saved.
import { distance, nearestNode } from "./graph.js";

const OFF_CAMPUS_METERS = 150;

// getPosition() asks the browser once and waits for the answer:
//   { lat: 10.32223, lng: 123.89802, accuracy: 12 }     accuracy is in meters
// If it fails, the error's message says what the user can do.
export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!window.isSecureContext || !navigator.geolocation) {
      reject(new Error("Location only works on the https link. Type where you are instead."));
      return;
    }

    const onSuccess = ({ coords }) => {
      resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy });
    };
    const onError = (error) => {
      const blocked = error.code === error.PERMISSION_DENIED;
      reject(new Error(blocked
        ? "Location is blocked. Allow it in your browser's settings, or type where you are."
        : "Couldn't find your location. Try again, or type where you are."));
    };
    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy: true, // use GPS if there is one
      timeout: 15000,           // give up after 15 seconds
      maximumAge: 0             // don't reuse an old position
    });
  });
}

// makeLocationItem(nodes, position) turns a position into something the From
// box accepts, just like a building from the search list. The route starts at
// the closest node. Returns null if the position is too far from campus.
export function makeLocationItem(nodes, position) {
  const node = nearestNode(nodes, position);
  if (distance(node, position) > OFF_CAMPUS_METERS) return null;

  const place = nearestNode(nodes.filter((n) => n.type === "place"), position);
  return { label: "My location", detail: `near ${place.name}`, node: node.id, floor: null, isMe: true, nearestPlace: place.id };
}
