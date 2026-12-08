import type { CSSProperties, ReactNode } from "react";

const lines: ReactNode[] = [
  <>
    <i>const</i> tom = {"{"}
  </>,
  <>
    {"  "}code: <b>["TypeScript", "Java"]</b>,
  </>,
  <>
    {"  "}cameras: <b>"always packed"</b>,
  </>,
  <>
    {"  "}curiosity: <em>Infinity</em>,
  </>,
  <>{"};"}</>,
  <>
    <i>await</i> tom.<u>build</u>(<b>"what's next"</b>);
  </>,
];

/** A little editor window floating over the landscape: the developer half. */
export default function HeroCode() {
  return (
    <a
      className="hero-code"
      href="#projects"
      aria-label="Tom writes code. See the projects."
    >
      <span className="hero-code-bar" aria-hidden="true">
        <span>● ● ●</span>
        <span>tom.ts</span>
        <span>↗</span>
      </span>
      <code aria-hidden="true">
        {lines.map((line, index) => (
          <span key={index} style={{ "--line": index } as CSSProperties}>
            {line}
          </span>
        ))}
      </code>
    </a>
  );
}
