import { TE_VISUALS_ORIGIN, TE_VISUALS_TOM_PORTFOLIO } from "../../../shared/te-visuals.js";
import { useState, type CSSProperties } from "react";
import { farRidge, nearRidge } from "../lib/heroRidge";
import PhotoTunnel from "../components/PhotoTunnel";
import FinaleSky from "../components/FinaleSky";
import UpstateMap from "../components/UpstateMap";
import LogoBurst from "../components/LogoBurst";
import SiteHeader from "../components/SiteHeader";
import { MotionToggle } from "../motion/MotionProvider";
import {
  PortfolioProvider,
  CollectionToolbar,
  CollectionGrid,
  CatalogStatus,
} from "../components/Portfolio";
import Workbench from "../components/Workbench";
import ContactCard from "../components/ContactCard";
import Gallery from "../components/Gallery";
import Ticker from "../components/Ticker";
import { useHomeExperience } from "../motion/useExperience";

const heroBack = "/assets/hero/depth-back.webp";


// Back to front. The title sits between the sky and the mountains.
function HeroLayer({ name, src, clip }: { name: string; src: string; clip?: string }) {
  const clipId = `${name.split(" ").pop()}-clip`;
  return (
    <svg
      className={`hero-depth-photo ${name}`}
      viewBox="0 0 1920 1280"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {clip && (
        <defs>
          <clipPath id={clipId}>
            <path d={clip} />
          </clipPath>
        </defs>
      )}
      <image
        href={src}
        width="1920"
        height="1280"
        clipPath={clip ? `url(#${clipId})` : undefined}
      />
    </svg>
  );
}

function HeroLayers() {
  return (
    <>
      <HeroLayer name="hero-layer-sky" src={heroBack} />
      <HeroLayer name="hero-depth-foreground hero-layer-far" src={heroBack} clip={farRidge} />
      <div className="hero-fog hero-fog-far" aria-hidden="true" />
      <HeroLayer name="hero-layer-near" src={heroBack} clip={nearRidge} />
      <div className="hero-fog hero-fog-near" aria-hidden="true" />
      <HeroLayer name="hero-layer-hill" src="/assets/hero/depth-hill.webp" />
      <HeroLayer name="hero-layer-tree" src="/assets/hero/depth-tree.webp" />
    </>
  );
}

export default function HomePage() {
  const [composeRequest, requestCompose] = useState(0);
  useHomeExperience();
  return (
    <PortfolioProvider>
      <>
        <a className="skip" href="#main">
          {"Skip to content"}
        </a>
        <div className="reading-progress" aria-hidden="true"></div>
        <SiteHeader home={true} />
        <div className="liquid-environment" aria-hidden="true"></div>
        <canvas id="ambient-field" aria-hidden="true"></canvas>
        <aside className="chapter-nav" aria-label="Page chapters">
          <a href="#home" aria-label="Introduction">
            <i></i>
            <span>{"START"}</span>
          </a>
          <a href="#photography" aria-label="Photography chapter">
            <i></i>
            <span>{"OBSERVE"}</span>
          </a>
          <a href="#projects" aria-label="Coding projects chapter">
            <i></i>
            <span>{"BUILD"}</span>
          </a>
          <a href="#about" aria-label="About Tom chapter">
            <i></i>
            <span>{"HUMAN"}</span>
          </a>
          <a href="#contact" aria-label="Contact chapter">
            <i></i>
            <span>{"CONNECT"}</span>
          </a>
        </aside>
        <main id="main" className="home-content">
          <section
            className="hero hero-depth scroll-scene"
            id="home"
            aria-labelledby="hero-title"
          >
            <div className="hero-stage">
              <HeroLayers />
              <canvas className="hero-gl hero-gl-sky" aria-hidden="true" />
              <canvas className="hero-gl hero-gl-land" aria-hidden="true" />
              <div className="hero-depth-shade" aria-hidden="true" />
              <div className="viewfinder-label">
                <i className="record-dot"></i>
                <span>{"THOMAS WILLIAMS"}</span>
                <span>
                  {"PERSONAL EXPLORATIONS / "}
                  <span className="year">{new Date().getFullYear()}</span>
                </span>
              </div>
              <div className="hero-title-group">
                <span className="hero-kicker">
                  {"CODE. CAMERAS. CURIOSITY."}
                </span>
                <h1 id="hero-title">
                  <span className="title-row title-row-one">{"FOCUSED"}</span>{" "}
                  <span className="title-row title-row-two">
                    {"ON TOM"}
                    <span className="title-dot">{"."}</span>
                  </span>
                </h1>
              </div>
              <div
                className="hero-depth-exposures"
                role="group"
                aria-label="Explore my photographs"
              >
                <a
                  className="hero-depth-print"
                  href="#photo/1837b224-0831-4e3c-a203-a406a79343e0/3a09cc7b-9ee7-4362-9108-478f35d95b62"
                  aria-label="View the vintage BMW photograph from Adam LZ World Tour"
                >
                  <img
                    src="https://cdn.tevisuals.com/public/portfolio/automotive/adam-lz-world-tour/pic00002-2-1778091089194.webp"
                    width="2400"
                    height="1600"
                    alt=""
                  />
                  <span>
                    01 / ADAM LZ WORLD TOUR <b aria-hidden="true">↗</b>
                  </span>
                </a>
                <a
                  className="hero-depth-print"
                  href="#photo/009bd361-4add-481a-9715-7bea5e962b1d/c0fe2e74-dc56-4c52-a2dc-d7a40923119c"
                  aria-label="View the blue Shelby photograph from Buffalo Cars and Coffee"
                >
                  <img
                    src="https://cdn.tevisuals.com/public/portfolio/automotive/buffalo-cars-and-coffee/pic00054-1778105558661.webp"
                    width="1600"
                    height="2400"
                    alt=""
                  />
                  <span>
                    02 / BUFFALO CARS &amp; COFFEE <b aria-hidden="true">↗</b>
                  </span>
                </a>
              </div>
              <div className="hero-intro">
                <span className="tiny-label">
                  {"THE PERSON BEHIND THE PIXELS"}
                </span>
                <p>
                  {"Hey, I’m Tom."}
                  <br />
                  {"I build things. I take photos."}
                  <br />
                  {"I see where curiosity takes me."}
                </p>
                <span className="hero-location">
                  <i></i>
                  {" UPSTATE NEW YORK"}
                </span>
              </div>
              <a className="scroll-invitation" href="#photography">
                <span className="scroll-mouse">
                  <i></i>
                </span>
                <span>
                  {"SCROLL TO FIND YOUR FOCUS"}
                  <small>{"OR JUMP STRAIGHT TO THE WORK ↗"}</small>
                </span>
                <b>{"↓"}</b>
              </a>
              <div className="hero-telemetry" aria-hidden="true">
                <span>{"35 MM / A DIFFERENT PERSPECTIVE"}</span>
                <span className="depth-meter">
                  {"DEPTH "}
                  <b id="depth-value">{"000"}</b>
                </span>
              </div>
            </div>
          </section>
          <PhotoTunnel />
          <Ticker />
          <section
            className="photography section"
            id="photography"
            aria-labelledby="photo-heading"
          >
            <div className="photo-pin wrap">
              <div className="section-index reveal">
                <span>{"01 / OBSERVE_MODE"}</span>
                <span>{"THE WORLD, THROUGH MY VIEWFINDER"}</span>
              </div>
              <div className="section-heading">
                <h2 id="photo-heading">
                  <span className="photo-title-line" data-reveal>
                    {"CHASING"}
                  </span>
                  <br />
                  <span className="photo-title-line" data-reveal>
                    {"THE "}
                    <em>{"FEELING."}</em>
                  </span>
                </h2>
                <div>
                  <p>
                    {"The cars. The places. The moments in between."}
                    <br className="desktop-break" />
                    {" Here’s what caught my eye."}
                  </p>
                  <span className="small-note">
                    {"PHOTOGRAPHY BY TOM WILLIAMS"}
                  </span>
                </div>
              </div>
              <CollectionToolbar />
              <div className="collection-viewport">
                <CollectionGrid />
              </div>
              <div className="filmstrip-track" aria-hidden="true">
                <span></span>
              </div>
              <CatalogStatus />
              <div className="section-end">
                <span>{"REAL PLACES. REAL MOMENTS. MY POINT OF VIEW."}</span>
                <a
                  className="text-link"
                  href={TE_VISUALS_TOM_PORTFOLIO}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {"Prints & full photo library "}
                  <span>{"↗"}</span>
                </a>
              </div>
            </div>
          </section>
          <section
            className="projects section"
            id="projects"
            aria-labelledby="project-heading"
          >
            <div className="wrap">
              <div className="section-index reveal">
                <span>{"02 / BUILD_MODE"}</span>
                <span>{"CURIOSITY, COMPILED."}</span>
              </div>
              <div className="section-heading">
                <h2 id="project-heading">
                  <span className="workbench-title-word" data-reveal>
                    {"THE"}
                  </span>
                  <br />
                  <em data-reveal>{"WORKBENCH."}</em>
                </h2>
                <div>
                  <p>
                    {"A few things I’ve built."}
                    <br className="desktop-break" />
                    {" Pick a project. Take a closer look."}
                  </p>
                  <a
                    className="text-link"
                    href="https://github.com/404twillCODE"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {"Find me on GitHub "}
                    <span>{"↗"}</span>
                  </a>
                </div>
              </div>
              <div className="workbench-note" data-reveal>
                {"built because I wanted it to exist."}
                <span aria-hidden="true">{"↙"}</span>
              </div>
              <Workbench />
            </div>
          </section>
          <LogoBurst />
          <section
            className="about section wrap"
            id="about"
            aria-labelledby="about-heading"
          >
            <div className="section-index reveal">
              <span>{"03 / HUMAN_MODE"}</span>
              <span>{"MORE THAN A BROWSER TAB"}</span>
            </div>
            <div className="about-grid">
              <div className="portrait reveal">
                <img
                  src="/assets/tom-portrait.png"
                  width="1080"
                  height="1080"
                  alt="Tom standing beside his Chrysler 300 under a colorful evening sky"
                  loading="lazy"
                />
                <span className="portrait-sheen" aria-hidden="true" />
                <span className="portrait-label" data-reveal>
                  {"THOMAS WILLIAMS "}
                  <span>{"THAT’S ME ↗"}</span>
                </span>
                <span className="portrait-sticker" data-reveal>
                  {"OFFLINE"}
                  <br />
                  {"IS A GOOD"}
                  <br />
                  <em>{"PLACE TO BE."}</em>
                </span>
              </div>
              <div className="about-copy">
                <span className="small-note" data-reveal>
                  {"HEY AGAIN. I’M TOM."}
                </span>
                <h2 id="about-heading">
                  <span className="about-title-line" data-reveal>
                    {"A HUMAN."}
                  </span>
                  <br />
                  <span className="about-title-line" data-reveal>
                    {"NOT JUST"}
                  </span>
                  <br />
                  <span className="about-title-line" data-reveal>
                    {"A "}
                    <em>{"HANDLE."}</em>
                  </span>
                </h2>
                <p className="reveal">
                  {
                    "I’m a computer science student at SUNY Poly, based in Upstate New York. Some days I’m building an app. Other days I’m finding a back road, heading to a car meet, or taking the long way home with my camera."
                  }
                </p>
                <p className="reveal">
                  {
                    "Code and photography scratch the same itch for me: noticing a little detail, figuring out what it could become, and making it feel right."
                  }
                </p>
                <div className="now-list">
                  <div className="reveal">
                    <span>{"LEARNING"}</span>
                    <strong>{"Computer science @ SUNY Poly"}</strong>
                  </div>
                  <div className="reveal">
                    <span>{"BUILDING"}</span>
                    <strong>{"Tools I’d want to use myself"}</strong>
                  </div>
                  <div className="reveal">
                    <span>{"EXPLORING"}</span>
                    <strong>{"Back roads & the next idea"}</strong>
                  </div>
                </div>
                <a
                  className="text-link"
                  href="https://instagram.com/thomasw_300"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {"A little more of my world "}
                  <span>{"↗"}</span>
                </a>
              </div>
            </div>
          </section>
          <UpstateMap />
          <section
            className="contact section"
            id="contact"
            aria-labelledby="contact-heading"
          >
            <div className="wrap">
              <div className="section-index reveal">
                <span>{"04 / CONNECT_MODE"}</span>
                <span>{"LET’S SEE WHERE AN IDEA GOES"}</span>
              </div>
              <div className="contact-layout">
                <div className="contact-intro">
                  <span className="contact-kicker" data-reveal>
                    {"YOUR NEXT IDEA. A LITTLE CURIOSITY."}
                  </span>
                  <h2 id="contact-heading">
                    <span data-reveal>{"LET’S MAKE"}</span>
                    <br />
                    <em data-reveal>{"IT HAPPEN."}</em>
                  </h2>
                  <p data-reveal>
                    {"A photo worth keeping. Something worth building."}
                    <br className="desktop-break" />
                    {" Or an idea we haven’t figured out yet."}
                  </p>
                  <div
                    className="contact-topics"
                    aria-label="Start a conversation"
                  >
                    <a
                      href={`${TE_VISUALS_ORIGIN}/book`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{"01"}</span>
                      {" A photo shoot "}
                      <b>{"↗"}</b>
                    </a>
                    <button
                      data-contact=""
                      onClick={() => requestCompose((value) => value + 1)}
                    >
                      <span>{"02"}</span>
                      {" Something to build "}
                      <b>{"↗"}</b>
                    </button>
                    <button
                      data-contact=""
                      onClick={() => requestCompose((value) => value + 1)}
                    >
                      <span>{"03"}</span>
                      {" Just an idea "}
                      <b>{"↗"}</b>
                    </button>
                  </div>
                </div>
                <ContactCard request={composeRequest} />
              </div>
              <div className="contact-bottom">
                <p>
                  {"Code. Cameras. Good conversations."}
                  <span>{"UPSTATE NEW YORK / WHEREVER THE IDEA TAKES US"}</span>
                </p>
                <div className="social-links">
                  <a
                    href="https://instagram.com/thomasw_300"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {"Instagram "}
                    <span>{"↗"}</span>
                  </a>
                  <a
                    href="https://github.com/404twillCODE"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {"GitHub "}
                    <span>{"↗"}</span>
                  </a>
                </div>
              </div>
            </div>
          </section>
        </main>
        <div className="finale">
        <div className="horizon" aria-hidden="true">
          <div className="horizon-stage">
          <div className="horizon-sun" />
          <div className="horizon-beams" />
          <svg className="horizon-ridge" viewBox="0 520 1920 220" preserveAspectRatio="none">
            <path d={farRidge} />
            <path d={nearRidge} />
          </svg>
          <FinaleSky />
          <p>
            {["FOCUSED", "ON", "TOM."].map((word, w) => (
              <span className="horizon-word" key={word}>
                {[...word].map((letter, i) => (
                  <b key={i} style={{ "--i": [0, 7, 9][w] + i } as CSSProperties}>
                    <i>{letter}</i>
                  </b>
                ))}
              </span>
            ))}
          </p>
                  </div>
        </div>
        <div className="horizon-floor" aria-hidden="true" />
        <footer className="wrap footer home-footer">
          <a className="brand" href="#home">
            <span className="brand-mark" aria-hidden="true">
              <img
                src="/assets/brand/focused-on-tom.svg"
                alt=""
                width="36"
                height="36"
              />
            </span>
            <span>{"focused on tom."}</span>
          </a>
          <span>
            {"© "}
            <span className="year">{new Date().getFullYear()}</span>
            {" TOM WILLIAMS"}
          </span>
          <a href="#home">
            {"MADE WITH A LITTLE CURIOSITY "}
            <span>{"↑"}</span>
          </a>
          <MotionToggle id="motion-toggle" />
        </footer>
        </div>
        <Gallery />
      </>
    </PortfolioProvider>
  );
}
