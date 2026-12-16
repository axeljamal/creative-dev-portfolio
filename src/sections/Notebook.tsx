// Notebook: the write-ups that already exist, as illustrated cards in a row you can step through. Every card opens
// a real page; nothing here is a placeholder.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LuArrowRight, LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { Reveal, Section } from "../components/Section";
import "./yapa.css";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ART: Record<string, ReactNode> = {
  story: (
    <g {...S}>
      <path d="M70 250c30-70 60-70 80-30s50 40 80-30" />
      <circle cx="70" cy="250" r="7" fill="currentColor" fillOpacity=".3" />
      <circle cx="230" cy="190" r="7" fill="currentColor" fillOpacity=".3" />
      <path d="M96 120h108M96 92h64" />
      <rect x="62" y="64" width="176" height="84" rx="8" />
    </g>
  ),
  report: (
    <g {...S}>
      <rect x="74" y="60" width="152" height="220" rx="8" />
      <path d="M96 100h108M96 126h108M96 152h70" />
      <path d="M100 250v-34M130 250v-58M160 250v-22M190 250v-70" strokeWidth="6" />
    </g>
  ),
  slides: (
    <g {...S}>
      <rect x="56" y="80" width="188" height="120" rx="8" />
      <path d="M150 200v40M112 262l38-22 38 22" />
      <path d="M84 168l34-38 26 22 36-40" />
    </g>
  ),
  guide: (
    <g {...S}>
      <path d="M64 168 150 96l86 72" />
      <path d="M82 156v112h136V156" />
      <rect x="132" y="206" width="36" height="62" />
      <path d="M52 268h196" />
    </g>
  ),
  bale: (
    <g {...S}>
      <path d="M56 142 150 78l94 64" />
      <path d="M76 142v118M224 142v118M52 260h196" />
      <circle cx="150" cy="196" r="34" />
      <circle cx="150" cy="196" r="9" fill="currentColor" fillOpacity=".3" />
    </g>
  ),
  race: (
    <g {...S}>
      <path d="M150 70v150M150 80c50 30 66 76 70 130h-70M150 104c-34 26-48 62-52 106h52" />
      <path d="M84 236h132l-18 30H102Z" />
      <path d="M52 290c16-10 32-10 48 0s32 10 48 0 32-10 48 0 32 10 48 0" />
    </g>
  ),
};

const NOTES = [
  { tag: "Story", art: "story", tone: "rose", title: "The Windfall Story: from a glut to a table, scroll by scroll.", href: "https://demo.marea-dvipa.uk/story/" },
  { tag: "Report", art: "report", tone: "indigo", title: "The Windfall technical report: how the app was designed, built and tested.", href: "https://marea-dvipa.uk/windfall-report/" },
  { tag: "Slides", art: "slides", tone: "gold", title: "Windfall in slides.", href: "https://marea-dvipa.uk/windfall-slides/" },
  { tag: "Guide", art: "guide", tone: "teal", title: "The Marea Dvīpa website guide: direct bookings for B&Bs and guest houses.", href: "https://marea-dvipa.uk/web/" },
  { tag: "Media Lab", art: "bale", tone: "soga", title: "The Bale: the Media Lab as a room where the ensemble plays each score.", href: "https://marea-dvipa.uk/bale" },
  { tag: "Game", art: "race", tone: "green", title: "Dua Pulau Regatta: a sailing race around the two islands.", href: "/race/" },
];

export function Notebook() {
  const track = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      const n = max <= 4 ? 1 : Math.ceil(max / el.clientWidth) + 1;
      setPages(n);
      setPage(max <= 4 ? 0 : Math.round((el.scrollLeft / max) * (n - 1)));
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  const go = (d: number) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.9, behavior: "smooth" });

  return (
    <Section id="notebook" eyebrow="Notebook" title="How it was made">
      <Reveal>
        <div className="y-track no-scrollbar" ref={track} role="group" aria-label="Write-ups" tabIndex={0}>
          {NOTES.map((n) => {
            const out = n.href.startsWith("http");
            return (
              <a key={n.href} className="y-note" href={n.href} {...(out ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <span className={"y-cover " + n.tone}>
                  <svg viewBox="0 0 300 340" aria-hidden="true">
                    {ART[n.art]}
                  </svg>
                  <b>{n.tag}</b>
                </span>
                <span className="y-note-t">{n.title}</span>
                <span className="y-read">
                  Read the note <LuArrowRight aria-hidden="true" />
                </span>
              </a>
            );
          })}
        </div>
        {pages > 1 && (
          <div className="y-ctl">
            <div className="y-dashes" aria-hidden="true">
              {Array.from({ length: pages }, (_, i) => (
                <i key={i} className={i === page ? "on" : ""} />
              ))}
            </div>
            <div className="y-arrows">
              <button type="button" aria-label="Earlier notes" disabled={page === 0} onClick={() => go(-1)}>
                <LuChevronLeft aria-hidden="true" />
              </button>
              <button type="button" aria-label="More notes" disabled={page === pages - 1} onClick={() => go(1)}>
                <LuChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </Reveal>
    </Section>
  );
}
