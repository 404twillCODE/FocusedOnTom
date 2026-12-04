/** New York as a raised slab with upright pins. Collection pins can be added to
 * PLACES later. The tilt is built into the projection, so labels stay sharp. */
const project = (lon: number, lat: number): [number, number] => [
  Math.round((lon + 80) * 100),
  Math.round((45.2 - lat) * 137 * 0.66),
];
const shape = (coordinates: [number, number][]) =>
  "M" + coordinates.map(([lon, lat]) => project(lon, lat).join(",")).join(" L") + " Z";

const STATE = shape([
  [-79.76, 42], [-79.76, 42.27], [-79.45, 42.45], [-79.06, 42.69],
  [-78.86, 42.84], [-78.91, 42.95], [-79.07, 43.08], [-79.05, 43.26],
  [-78.46, 43.37], [-77.99, 43.37], [-77.6, 43.25], [-76.95, 43.27],
  [-76.7, 43.34], [-76.5, 43.47], [-76.23, 43.53], [-76.2, 43.68],
  [-76.1, 43.87], [-76.3, 43.97], [-76.36, 44.1], [-75.97, 44.35],
  [-75.5, 44.7], [-75.3, 44.84], [-74.73, 44.99], [-73.34, 45.01],
  [-73.37, 44.75], [-73.39, 44.6], [-73.3, 44.45], [-73.32, 44.2],
  [-73.44, 44.04], [-73.39, 43.75], [-73.25, 43.57], [-73.28, 43.2],
  [-73.29, 42.75], [-73.5, 42.08], [-73.49, 41.65], [-73.55, 41.29],
  [-73.48, 41.21], [-73.73, 41.1], [-73.66, 41], [-73.78, 40.87],
  [-73.7, 40.9], [-73.4, 40.94], [-73.05, 40.96], [-72.6, 40.98],
  [-72.3, 41.14], [-72.35, 41.03], [-71.86, 41.07], [-72.4, 40.86],
  [-72.9, 40.73], [-73.45, 40.62], [-73.94, 40.55], [-74.03, 40.65],
  [-73.97, 40.78], [-73.9, 41], [-74.2, 41.14], [-74.7, 41.36],
  [-74.98, 41.5], [-75.07, 41.65], [-75.36, 42],
]);
const FINGER_LAKES: [number, number, number, number][] = [
  [-76.72, 42.9, -76.55, 42.5],
  [-76.95, 42.85, -76.9, 42.4],
  [-77.12, 42.85, -77.17, 42.55],
  [-76.42, 42.95, -76.32, 42.75],
];
// name, longitude, latitude, pin height, label side
const PLACES: [string, number, number, number, "left" | "right"][] = [
  ["BUFFALO", -78.88, 42.89, 54, "left"],
  ["ROCHESTER", -77.61, 43.16, 62, "left"],
  ["SYRACUSE", -76.15, 43.05, 84, "left"],
  ["ROME", -75.46, 43.21, 60, "right"],
  ["LAKE PLACID", -73.98, 44.28, 46, "left"],
  ["BINGHAMTON", -75.91, 42.1, 34, "left"],
  ["ALBANY", -73.76, 42.65, 56, "right"],
];
const DEPTH = 34;
const road = (...stops: [number, number][]) =>
  "M" + stops.map(([lon, lat]) => project(lon, lat).join(",")).join(" L");
// Decorative routes between the towns, not a road map.
const ROADS = [
  road([-78.88, 42.89], [-77.61, 43.16], [-76.15, 43.05], [-75.46, 43.21], [-74.5, 42.9], [-73.76, 42.65]),
  road([-73.76, 42.65], [-73.7, 43.4], [-73.98, 44.28]),
  road([-76.15, 43.05], [-75.91, 42.1], [-74.6, 41.65], [-73.97, 40.78]),
];
const PEAKS: [number, number, number][] = [
  [-74.35, 44.05, 34], [-74.05, 44.12, 48], [-73.8, 43.98, 30],
  [-74.55, 43.75, 24], [-74.4, 42.1, 28], [-74.15, 42.05, 20],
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
          viewBox="-70 -50 930 540"
          role="img"
          aria-label="Map of New York State showing Buffalo, Rochester, Syracuse, Rome, Lake Placid, Binghamton and Albany"
        >
          <defs>
            <linearGradient id="upstate-top" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#2b5161" />
              <stop offset="1" stopColor="#10202b" />
            </linearGradient>
            <linearGradient id="upstate-light" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#ff8054" stopOpacity="0.6" />
              <stop offset="1" stopColor="#ff8054" stopOpacity="0" />
            </linearGradient>
            <pattern id="upstate-grid" width="34" height="23" patternUnits="userSpaceOnUse">
              <path d="M34 0H0V23" fill="none" stroke="#a7dce9" strokeOpacity="0.12" />
            </pattern>
            <clipPath id="upstate-clip">
              <path d={STATE} />
            </clipPath>
          </defs>
          <g className="upstate-slab">
            {Array.from({ length: DEPTH / 2 }, (_, index) => (
              <path
                key={index}
                d={STATE}
                transform={`translate(0 ${DEPTH - index * 2})`}
                fill={index === 0 ? "#ff8054" : "#0a151c"}
              />
            ))}
            <path className="upstate-land" d={STATE} fill="url(#upstate-top)" />
            <path className="upstate-trace" d={STATE} pathLength={1} />
            <g clipPath="url(#upstate-clip)">
              <rect x="0" y="0" width="860" height="460" fill="url(#upstate-grid)" />
              {FINGER_LAKES.map(([a, b, c, d]) => (
                <path
                  key={a}
                  className="upstate-lake"
                  d={`M${project(a, b).join(",")} L${project(c, d).join(",")}`}
                />
              ))}
            </g>
          </g>
          {PEAKS.map(([lon, lat, tall]) => {
            const [x, y] = project(lon, lat);
            return (
              <g key={lon} className="upstate-peak" transform={`translate(${x} ${y})`}>
                <path d={`M${-tall * 0.8} 0L0 ${-tall}L0 6Z`} fill="#5d93a4" />
                <path d={`M${tall * 0.8} 0L0 ${-tall}L0 6Z`} fill="#264755" />
              </g>
            );
          })}
          {ROADS.map((d, index) => (
            <g key={d}>
              <path className="upstate-road" d={d} />
              <path className="upstate-drive" d={d} pathLength={1} style={{ animationDelay: `${index * -1.3}s` }} />
            </g>
          ))}
          <text className="upstate-water" {...{ x: 150, y: 70 }}>LAKE ONTARIO</text>
          <text className="upstate-water" {...{ x: -62, y: 205 }}>LAKE ERIE</text>
          {PLACES.map(([name, lon, lat, height, side], index) => {
            const [x, y] = project(lon, lat);
            return (
              <g key={name} transform={`translate(${x} ${y})`}>
                <path
                  className="upstate-beam"
                  d={`M-2 0L-13 ${-height - 40}L13 ${-height - 40}L2 0Z`}
                  fill="url(#upstate-light)"
                  style={{ animationDelay: `${index * -0.7}s` }}
                />
                <ellipse className="upstate-ping" rx="9" ry="6" style={{ animationDelay: `${index * 0.4}s` }} />
                <g className="upstate-pin" style={{ animationDelay: `${index * -0.5}s` }}>
                  <path d={`M0 0V${-height}`} />
                  <circle cy={-height} r="6" />
                  <text
                    x={side === "left" ? -12 : 12}
                    y={-height + 5}
                    textAnchor={side === "left" ? "end" : "start"}
                  >
                    {name}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
