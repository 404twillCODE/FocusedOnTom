/** An oversized outlined line that slides sideways without end. */
export default function Drift({
  words,
  reverse = false,
}: {
  words: string;
  reverse?: boolean;
}) {
  return (
    <div className={"drift" + (reverse ? " reverse" : "")} aria-hidden="true">
      <div>
        {[0, 1, 2, 3].map((copy) => (
          <span key={copy}>{words} ·</span>
        ))}
      </div>
    </div>
  );
}
