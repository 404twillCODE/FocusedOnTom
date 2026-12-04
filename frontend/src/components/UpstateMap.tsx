/** A tilted map of New York. Collection pins can be added to PLACES later. */
const point = (lon: number, lat: number) =>
  `${Math.round((lon + 80) * 100)},${Math.round((45.2 - lat) * 137)}`;
const shape = (coordinates: [number, number][]) =>
  "M" + coordinates.map(([lon, lat]) => point(lon, lat)).join(" L") + " Z";

const STATE = shape([
  [-79.76, 42], [-79.76, 42.27], [-79.06, 42.69], [-78.91, 42.89],
  [-79.02, 43.27], [-78.46, 43.37], [-77.76, 43.34], [-77, 43.27],
  [-76.5, 43.46], [-76.23, 43.53], [-76.19, 43.96], [-76.36, 44.1],
  [-75.8, 44.5], [-75.3, 44.84], [-74.73, 45], [-73.34, 45.01],
  [-73.39, 44.6], [-73.3, 44.2], [-73.44, 43.7], [-73.25, 43.57],
  [-73.28, 42.75], [-73.5, 42.05], [-73.55, 41.2], [-73.73, 41.1],
  [-73.65, 41], [-73.9, 40.85], [-74, 40.7], [-73.9, 41],
  [-74.7, 41.36], [-75.07, 41.6], [-75.36, 42],
]);
const ISLAND = shape([
  [-73.9, 40.78], [-73.6, 40.92], [-72.6, 40.99], [-71.9, 41.07],
  [-72.9, 40.7], [-73.95, 40.57],
]);
const PLACES: [string, number, number][] = [
  ["BUFFALO", -78.88, 42.89],
  ["ROCHESTER", -77.61, 43.16],
  ["SYRACUSE", -76.15, 43.05],
  ["ROME", -75.46, 43.21],
  ["LAKE PLACID", -73.98, 44.28],
  ["BINGHAMTON", -75.91, 42.1],
  ["ALBANY", -73.76, 42.65],
];

export default function UpstateMap() {
  return (
    <section className="upstate section wrap" aria-labelledby="upstate-heading">
      <h2 id="upstate-heading">
        UPSTATE <em>NEW YORK.</em>
      </h2>
      <p>Where the back roads are.</p>
      <div className="upstate-stage">
        <svg
          viewBox="-20 0 860 660"
          role="img"
          aria-label="Map of New York State showing Buffalo, Rochester, Syracuse, Rome, Lake Placid, Binghamton and Albany"
        >
          <path className="upstate-shadow" d={`${STATE} ${ISLAND}`} />
          <path className="upstate-land" d={`${STATE} ${ISLAND}`} />
          {PLACES.map(([name, lon, lat], index) => {
            const [x, y] = point(lon, lat).split(",").map(Number);
            return (
              <g key={name} transform={`translate(${x} ${y})`}>
                <circle className="upstate-ping" r="7" style={{ animationDelay: `${index * 0.4}s` }} />
                <circle className="upstate-dot" r="5" />
                <text y={name === "ROME" ? -14 : 24}>{name}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
