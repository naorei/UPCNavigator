# UP Cebu Campus Navigation

Finds the shortest walking route between two places at UP Cebu. The campus is a weighted, undirected graph, and the route comes from our own implementation of Dijkstra's algorithm. The "Avoid the rain" option prefers covered paths. Each route comes with step-by-step directions, a shelter breakdown and a shareable link. ETAs assume a walking speed of 80 m per minute.

## Run it

You need an internet connection for the map.

1. Download or clone this repository.
2. Open a terminal in the project folder and run `python -m http.server 8000`.
3. Open http://localhost:8000 in a browser.

In VS Code, you can use the Live Server extension instead of steps 2 and 3.

Don't open `index.html` by double-clicking it. The browser blocks the scripts, and OpenStreetMap blocks the map images.

## Use my location

The "My location" button needs an https link or `localhost`, because browsers block location everywhere else. The position stays on the device and only sets the start of the route.

To try it away from campus, open Chrome's DevTools, choose More tools, then Sensors, and set the location to latitude 10.32223 and longitude 123.89802 (Science Building).

## Test it

With Node.js 18 or newer, run `npm test` in the project folder. There is nothing to install.

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `css/style.css` | The page |
| `src/data/campus.js` | The map data: nodes, edges, places and areas |
| `src/graph.js` | Builds the adjacency list and checks that the campus is connected |
| `src/dijkstra.js` | Finds the shortest route |
| `src/search.js` | Finds buildings and rooms from what someone types |
| `src/areas.js` | Groups an area's rooms by floor for the panel |
| `src/location.js` | Finds the point on campus closest to the user |
| `src/panel.js` | The panel that opens when you tap a building |
| `src/map.js` | Draws the map, its buttons and the route |
| `src/directions.js` | Route statistics and step-by-step directions |
| `src/app.js` | Connects the page to the graph code |
| `tests/` | Tests, including the practice graph |

## Credits

- Map data © OpenStreetMap contributors
- Room lists from UPsee
- Weather data by [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
