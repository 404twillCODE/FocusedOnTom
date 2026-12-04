import { newYork } from "../lib/newYork";

/** A relief model of New York baked from real elevation data (see
 * scripts/bake-map.py). Collection pins can join newYork.places later. */
const LEFT = new Set(["BUFFALO", "ROCHESTER", "SYRACUSE", "LAKE PLACID", "BINGHAMTON", "NEW YORK CITY"]);
const RAISE: Record<string, number> = { SYRACUSE: 96, ROCHESTER: 68, ROME: 70, "NEW YORK CITY": 46 };

export default function UpstateMap() {
  const { width, height, outline, places, labels } = newYork;
  return (
    <section className="upstate section wrap" aria-labelledby="upstate-heading">
      <h2 id="upstate-heading">
        UPSTATE <em>NEW YORK.</em>
      </h2>
      <p>Where the back roads are.</p>
      <div className="upstate-stage">
        <svg
          viewBox={`-90 -90 ${width + 180} ${height + 110}`}
          role="img"
          aria-label={`Relief map of New York State showing ${places.map(([name]) => name.toLowerCase()).join(", ")}`}
        >
          <image className="upstate-relief" href="/assets/map/new-york.webp" width={width} height={height} />
          <path className="upstate-trace" d={outline} pathLength={1} />
          {labels.map(([name, x, y]) => (
            <text key={name} className="upstate-area" x={x} y={y}>
              {name}
            </text>
          ))}
          {places.map(([name, x, y], index) => {
            const tall = RAISE[name] ?? 52,
              left = LEFT.has(name);
            return (
              <g key={name} className="upstate-place" transform={`translate(${x} ${y})`}>
                <ellipse className="upstate-ping" rx="13" ry="9" style={{ animationDelay: `${index * 0.4}s` }} />
                <ellipse className="upstate-foot" rx="5" ry="3.5" />
                <path d={`M0 0V${-tall}`} />
                <circle cy={-tall} r="8" />
                <text x={left ? -16 : 16} y={-tall + 7} textAnchor={left ? "end" : "start"}>
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <small className="upstate-credit">
        Terrain: AWS Terrain Tiles (USGS and others) · Boundary: US Census Bureau
      </small>
    </section>
  );
}
