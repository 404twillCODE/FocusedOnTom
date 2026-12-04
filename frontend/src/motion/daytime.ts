/** The hero's light follows the visitor's clock. Add ?time=night (or dawn,
 * day, dusk) to the address to preview one. */
export type Daytime = {
  name: "dawn" | "day" | "dusk" | "night";
  tint: [number, number, number];
  lift: [number, number, number];
  stars: number;
};
const LIGHT: Record<Daytime["name"], Omit<Daytime, "name">> = {
  dawn: { tint: [1.08, 0.93, 0.95], lift: [0.06, 0.015, 0.035], stars: 0 },
  day: { tint: [1, 1, 1], lift: [0, 0, 0], stars: 0 },
  dusk: { tint: [1.16, 0.84, 0.7], lift: [0.045, 0, 0.012], stars: 0 },
  night: { tint: [0.36, 0.48, 0.72], lift: [0, 0.006, 0.032], stars: 1 },
};

export function daytime(date = new Date(), search = location.search): Daytime {
  const asked = new URLSearchParams(search).get("time");
  const hour = date.getHours();
  const name =
    asked && Object.hasOwn(LIGHT, asked)
      ? (asked as Daytime["name"])
      : hour >= 5 && hour < 8
        ? "dawn"
        : hour >= 8 && hour < 17
          ? "day"
          : hour >= 17 && hour < 20
            ? "dusk"
            : "night";
  return { name, ...LIGHT[name] };
}
