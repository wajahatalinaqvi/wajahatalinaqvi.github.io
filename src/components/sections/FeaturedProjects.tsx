"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { FILTER_EVENT } from "@/content/layers";
import { projects } from "@/content/projects";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { gsap, ScrollTrigger, useGSAP, pointerQuery } from "@/lib/motion";

const ProjectRibbon = dynamic(
  () => import("@/components/three/ProjectRibbon"),
  {
    ssr: false,
  },
);

const filters = ["All work", "Applications", "Storefronts"] as const;
const ribbonQuery = "(min-width: 900px) and (hover: hover) and (pointer: fine)";

function canRibbon() {
  if (!window.matchMedia(ribbonQuery).matches) return false;
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}
export function FeaturedProjects() {
  const [filter, setFilter] = useState<string>("All work");
  const root = useRef<HTMLElement>(null);
  const router = useRouter();
  const surface = useRef<HTMLDivElement>(null);
  const [ribbon, setRibbon] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const media = window.matchMedia(ribbonQuery);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setRibbon(canRibbon());
      setReduced(motion.matches);
    };
    update();
    media.addEventListener("change", update);
    motion.addEventListener("change", update);
    // Picking a layer in the hero stack filters this section.
    const pick = (event: Event) => {
      setFilter((event as CustomEvent<string>).detail);
      setActive(0);
    };
    window.addEventListener(FILTER_EVENT, pick);
    return () => {
      media.removeEventListener("change", update);
      motion.removeEventListener("change", update);
      window.removeEventListener(FILTER_EVENT, pick);
    };
  }, []);
  const ribbonItems = projects.filter(
    (project) => filter === "All work" || project.category === filter,
  );
  const current = ribbonItems[Math.min(active, ribbonItems.length - 1)];
  const open = (index: number) =>
    router.push(`/projects/${ribbonItems[index].slug}/`);
  const step = (dir: number) =>
    setActive((i) => Math.min(ribbonItems.length - 1, Math.max(0, i + dir)));
  useGSAP(
    () => {
      const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
      return () => cancelAnimationFrame(frame);
    },
    { scope: root, dependencies: [filter], revertOnUpdate: true },
  );
  // Archive rows: a screenshot trails the cursor, swapping as rows change.
  const [preview, setPreview] = useState<string | null>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(pointerQuery, () => {
        const list = root.current!.querySelector<HTMLElement>(".archive-list");
        const card =
          root.current!.querySelector<HTMLElement>(".archive-preview");
        if (!list || !card) return;
        gsap.set(card, {
          xPercent: -50,
          yPercent: -50,
          scale: 0.6,
          opacity: 0,
        });
        const xTo = gsap.quickTo(card, "x", { duration: 0.55, ease: "power3" });
        const yTo = gsap.quickTo(card, "y", { duration: 0.55, ease: "power3" });
        const rTo = gsap.quickTo(card, "rotate", {
          duration: 0.6,
          ease: "power3",
        });
        let lastX = 0;
        const move = (event: PointerEvent) => {
          xTo(event.clientX);
          yTo(event.clientY);
          rTo(gsap.utils.clamp(-10, 10, (event.clientX - lastX) * 0.6));
          lastX = event.clientX;
        };
        const enter = (event: PointerEvent) => {
          lastX = event.clientX;
          gsap.set(card, { x: event.clientX, y: event.clientY });
          gsap.to(card, {
            scale: 1,
            opacity: 1,
            duration: 0.45,
            ease: "expo.out",
          });
        };
        const leave = () =>
          gsap.to(card, {
            scale: 0.6,
            opacity: 0,
            duration: 0.3,
            ease: "power2.in",
          });
        list.addEventListener("pointermove", move, { passive: true });
        list.addEventListener("pointerenter", enter);
        list.addEventListener("pointerleave", leave);
        return () => {
          list.removeEventListener("pointermove", move);
          list.removeEventListener("pointerenter", enter);
          list.removeEventListener("pointerleave", leave);
        };
      });
      return () => media.revert();
    },
    { scope: root },
  );
  const featured = projects
    .slice(0, 4)
    .filter((project) => filter === "All work" || project.category === filter);
  return (
    <section ref={root} id="work" className="section work-section container">
      <SectionHeading
        label="Selected work"
        title="Built to solve. Made to last."
        description="A selection of application interfaces and commerce experiences I’ve helped bring to life."
      />
      <div className="work-toolbar">
        <div
          className="project-filters"
          role="group"
          aria-label="Filter featured projects"
        >
          {filters.map((item) => (
            <button
              type="button"
              key={item}
              aria-pressed={filter === item}
              onClick={() => {
                setFilter(item);
                setActive(0);
              }}
            >
              {item}
            </button>
          ))}
        </div>
        <span className="work-caption">Projects from 2023 to 2026</span>
      </div>
      <p className="sr-only" role="status">
        {ribbon ? ribbonItems.length : featured.length} projects shown
      </p>
      {ribbon && current ? (
        <div
          className="ribbon"
          ref={surface}
          role="region"
          aria-roledescription="carousel"
          aria-label="Projects. Drag, or use the arrow keys, to browse."
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") step(1);
            else if (event.key === "ArrowLeft") step(-1);
            else if (
              event.key === "Enter" &&
              event.target === event.currentTarget
            )
              open(active);
            else return;
            event.preventDefault();
          }}
        >
          <div className="ribbon-canvas">
            <ProjectRibbon
              key={filter}
              items={ribbonItems}
              active={active}
              onActive={setActive}
              onOpen={open}
              reduced={reduced}
              surface={surface}
            />
          </div>
          <div className="ribbon-caption" aria-live="polite">
            <p className="ribbon-count">
              {active + 1} of {ribbonItems.length}
              <span>{current.type}</span>
            </p>
            <h3 className="ribbon-title">{current.name}</h3>
            <p className="ribbon-summary">{current.summary}</p>
            <p className="ribbon-stack">{current.stack.join(", ")}</p>
          </div>
          <div className="ribbon-controls">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={active === 0}
              aria-label="Previous project"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={active === ribbonItems.length - 1}
              aria-label="Next project"
            >
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <Link
              className="button button-primary"
              href={`/projects/${current.slug}/`}
            >
              <span>Read the case study</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="project-grid" key={filter}>
            {featured.map((project) => (
              <ProjectCard
                key={project.slug}
                project={project}
                index={projects.indexOf(project)}
              />
            ))}
          </div>
          <details className="project-archive">
            <summary>
              More from the archive{" "}
              <span>
                04 projects <ArrowDown size={16} aria-hidden="true" />
              </span>
            </summary>
            <div className="archive-list">
              {projects.slice(4).map((project) => (
                <Link
                  href={`/projects/${project.slug}/`}
                  key={project.slug}
                  onPointerEnter={() => setPreview(project.image)}
                >
                  <span>
                    {project.name}
                    <small>{project.type}</small>
                  </span>
                  <span>
                    {project.stack.slice(0, 2).join(" / ")}
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </details>
        </>
      )}
      <div className="archive-preview" aria-hidden="true">
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={preview} src={preview} alt="" />
        )}
      </div>
    </section>
  );
}
