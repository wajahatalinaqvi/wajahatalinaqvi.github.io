"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Command, Menu, X } from "lucide-react";
import { openPalette } from "@/components/interactive/CommandPalette";
import { profile } from "@/content/profile";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion";

const links = ["Work", "About", "Expertise", "Experience", "Contact"];
// Stack Lab and Terminal are reachable through the command palette.

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);
  const header = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".header-inner", {
          y: -10,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
        });
        gsap.fromTo(
          ".reading-progress",
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              id: "reading-progress",
              start: 0,
              end: () => ScrollTrigger.maxScroll(window),
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      });
      return () => media.revert();
    },
    { scope: header, dependencies: [pathname], revertOnUpdate: true },
  );

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-15% 0px -55% 0px", threshold: 0 },
    );
    document
      .querySelectorAll("main section[id]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
      if (event.key === "Tab") {
        const items = [
          toggle.current,
          ...Array.from(
            nav.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [],
          ),
        ].filter(Boolean) as HTMLElement[];
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    const query = matchMedia("(min-width: 900px)");
    const close = () => setOpen(false);
    query.addEventListener("change", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      query.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <header ref={header} className="site-header">
      <span className="reading-progress" aria-hidden="true" />
      <div className="header-inner">
        <Link className="wordmark" href="/" aria-label="Wajahat Naqvi home">
          w<span className="wordmark-slash">/</span>n
          <span className="wordmark-dot">.</span>
        </Link>
        <Link className="header-note" href="/#contact">
          Developer. Problem solver.
        </Link>
        <button
          type="button"
          className="palette-trigger"
          onClick={openPalette}
          aria-label="Open command palette"
          aria-keyshortcuts="Control+K Meta+K /"
          data-cursor="Search"
        >
          <Command size={14} aria-hidden="true" />
          <span>K</span>
        </button>
        <button
          ref={toggle}
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="primary-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          ref={nav}
          id="primary-nav"
          className={`primary-nav ${open ? "is-open" : ""}`}
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <a
              key={link}
              href={`/#${link.toLowerCase()}`}
              aria-current={
                pathname === "/" && active === link.toLowerCase()
                  ? "location"
                  : undefined
              }
              onClick={() => setOpen(false)}
            >
              {link}
            </a>
          ))}
          <Link
            href="/blog/"
            aria-current={pathname.startsWith("/blog") ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            Blog
          </Link>
          <a href={profile.resume} className="resume-link">
            Résumé <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}
