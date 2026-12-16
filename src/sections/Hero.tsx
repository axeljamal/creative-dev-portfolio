// The opening: the Dua Pulau medallion turning slowly over the tide and leaning toward the pointer; along the bottom, a
// card for getting in touch, the name in the centre and one line on what I do, then a strip of the motifs. It takes the place of the welcome film.
import { useEffect, useRef } from "react";
import { LuArrowDown, LuArrowRight } from "react-icons/lu";
import { profile } from "../content/profile";
import { MOTIFS, motifSrc } from "../welcome/motifs";
import { useTheme } from "../theme";
import "./yapa.css";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STRIP = MOTIFS.concat(MOTIFS);

export function Hero() {
  const { theme } = useTheme();
  const stage = useRef<HTMLDivElement>(null);

  // the medallion leans a little toward the pointer
  useEffect(() => {
    const el = stage.current;
    if (!el || reduceMotion) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--lean-x", ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
        el.style.setProperty("--lean-y", ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const collaborate = () => window.dispatchEvent(new CustomEvent("contact-intent", { detail: "collaborate" }));

  return (
    <section id="home" aria-labelledby="home-title" className="y-hero">
      <div className="y-stage" ref={stage}>
        <div className="y-orb" aria-hidden="true">
          <img src={motifSrc("dua-pulau-medallion--buya", theme)} alt="" width="640" height="640" />
        </div>
      </div>

      <div className="y-foot">
        <aside className="y-book glass" aria-label="Get in touch">
          <div className="y-book-t">
            <strong>Work with me</strong>
            <span>A short conversation to see whether we are the right fit.</span>
          </div>
          <div className="y-book-b">
            <span className="y-avail">
              <i aria-hidden="true" />
              Open to roles and projects
            </span>
            <a className="y-btn" href="#contact" onClick={collaborate}>
              Get in touch <LuArrowRight aria-hidden="true" />
            </a>
          </div>
        </aside>
        <div className="y-name">
          <p className="y-eyebrow">Portfolio</p>
          <h1 id="home-title" className="y-word">
            {profile.name}
          </h1>
        </div>
        <div className="y-line glass">
          <p className="y-role">{profile.title}</p>
          <p>{profile.intro}</p>
          <a className="y-down" href="#work">
            View work <LuArrowDown aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="y-strip" aria-hidden="true">
        <div className="y-strip-run">
          {STRIP.map(([m], i) => (
            <img key={i} src={motifSrc(m, theme)} alt="" loading="lazy" decoding="async" />
          ))}
        </div>
      </div>
    </section>
  );
}
