import { useMemo } from "react";
import { safeUrl } from "../lib/catalog";
import { usePortfolio } from "./Portfolio";

/** A reel of photographs that rolls sideways as the page scrolls past. */
export default function FilmStrip() {
  const { catalog } = usePortfolio();
  // Second and third favourites, so it does not repeat the tunnel's openers.
  const frames = useMemo(
    () =>
      [1, 2, 3]
        .flatMap((round) =>
          catalog.map((collection) => ({
            collection,
            photo: [...collection.photos].sort(
              (a, b) => (b.starRating ?? 0) - (a.starRating ?? 0),
            )[round],
          })),
        )
        .filter((frame) => frame.photo)
        .slice(0, 16),
    [catalog],
  );
  if (!frames.length) return null;
  return (
    <section className="film-strip" aria-label="Film roll of photographs">
      <p className="film-label">THE FILM ROLL</p>
      <div className="film-window">
        <div className="film-reel">
          {frames.map(({ collection, photo }, index) => (
            <a
              key={photo.id}
              href={`#photo/${collection.id}/${photo.id}`}
              aria-label={`View a photograph from ${collection.name}`}
            >
              <img
                src={safeUrl(photo.thumbnailUrl || photo.url)}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span>
                {String(index + 1).padStart(2, "0")} · {collection.name}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
