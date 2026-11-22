import type { ComponentType } from "react";
import SiteHeader from "./SiteHeader";
import { MotionToggle } from "../motion/MotionProvider";
import { useMinecraftExperience } from "../motion/useExperience";
import { useMinecraftLibrary } from "../lib/useMinecraftLibrary";

export type WikiControls = ReturnType<typeof useMinecraftLibrary>;
export type WikiDefinition = {
  title: string;
  eyebrow: string;
  description: string;
  cover: string;
  coverAlt: string;
  sections: [id: string, label: string][];
  releaseUrl?: string;
  recipeSearch: string[];
  Content: ComponentType<WikiControls>;
};

export default function WikiPage({ definition }: { definition: WikiDefinition }) {
  const { title, eyebrow, description, cover, coverAlt, sections, releaseUrl, recipeSearch, Content } = definition;
  const controls = useMinecraftLibrary([], recipeSearch);
  useMinecraftExperience();

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <SiteHeader home={false} />
      <div className="mc-backdrop" aria-hidden="true" />
      <canvas id="mod-stars" aria-hidden="true" />
      <div className="mc-progress" aria-hidden="true" />
      <main id="main" className="wiki-layout">
        <aside className="wiki-sidebar">
          <a className="back-link" href="/minecraft#collection">← All mods</a>
          <p className="eyebrow">{title.toUpperCase()} / WIKI</p>
          <nav aria-label="Wiki sections">
            {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
          </nav>
          <div className="sidebar-release">
            <div className="release-heading">
              <span className="release-dot" aria-hidden="true" />
              <strong>Release pending</strong>
            </div>
            <p>The download will be available when this mod is published.</p>
            {releaseUrl && <a className="release-link" href={releaseUrl} target="_blank" rel="noopener noreferrer">View on Modrinth ↗</a>}
          </div>
        </aside>
        <article className="wiki-content">
          <header className="wiki-hero">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              <h1>{title}<span>The essentials.</span></h1>
              <p>{description}</p>
              <a className="text-link" href="#crafting">Jump to crafting ↓</a>
            </div>
            <img src={cover} alt={coverAlt} width="900" height="650" />
          </header>
          <Content {...controls} />
          <footer className="wiki-end">
            <a href="/minecraft">← Explore all mods</a>
            <a href="#main">Back to top ↑</a>
            <p>Code, assets, and documentation were created with AI assistance. Engine loops are original synthesized audio. There is no in-game generative AI functionality.</p>
          </footer>
        </article>
      </main>
      <footer className="mc-footer">
        <a href="/">Focused on Tom</a>
        <span>© 2026 Tom Williams</span>
        <a href="/#contact">Let’s connect ↗</a>
        <p>Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.</p>
        <MotionToggle id="mc-motion" />
      </footer>
    </>
  );
}
