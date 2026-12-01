import Image from "next/image";
import { ArrowDown, ArrowUpRight, Github, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SystemVisual } from "@/components/visuals/SystemVisual";
import { profile } from "@/content/profile";
import { HeroMotion } from "@/components/animations/HeroMotion";
import { HeroField } from "@/components/visuals/HeroField";

export function Hero() {
  return (
    <HeroMotion>
      <div className="hero-intro" data-hero>
        <span className="status-dot" />
        <span className="hero-scramble">SHOPIFY FULL-STACK DEVELOPER</span>
        <span className="intro-divider" />
        <span className="hero-scramble">BASED IN LAHORE, PK</span>
      </div>
      <HeroField />
      <div className="hero-spotlight" aria-hidden="true" />
      <h1
        id="hero-heading"
        aria-label="Hi, I’m Wajahat Naqvi, a Shopify Full-Stack Developer"
      >
        <span className="hero-mask hero-secondary">
          <span className="hero-line-group">
            <span className="hero-line hero-line-a">Hi, I’m</span>
            <span className="hero-avatar-wrap">
              <Image
                className="hero-avatar"
                src="/images/wajahat-naqvi.webp"
                alt=""
                width={180}
                height={180}
                priority
              />
            </span>
          </span>
        </span>
        <span className="hero-mask">
          <span className="hero-line hero-line-b">
            Wajahat<span className="headline-period">.</span>
          </span>
        </span>
        <span className="sr-only"> Naqvi, Shopify Full-Stack Developer</span>
      </h1>
      <p className="hero-description" data-hero>
        <span className="sr-only">
          I build Shopify apps, Liquid storefronts, React interfaces, and
          Laravel APIs, from interface to infrastructure.
        </span>
        <span aria-hidden="true">
          I build{" "}
          <span className="hero-rotator">
            <span className="hero-rotator-word">Shopify apps</span>
            <span className="hero-caret" />
          </span>
          <br />
          from interface to infrastructure.
        </span>
      </p>
      <div className="hero-actions" data-hero>
        <Button href="#work">View my work</Button>
        <Button href="#contact" secondary>
          Let’s connect
        </Button>
      </div>
      <div className="hero-socials" data-hero>
        <a href={profile.github} target="_blank" rel="noreferrer">
          <Github size={15} aria-hidden="true" />
          GitHub
          <ArrowUpRight size={12} aria-hidden="true" />
        </a>
        <span />
        <a href={profile.linkedin} target="_blank" rel="noreferrer">
          <Linkedin size={15} aria-hidden="true" />
          LinkedIn
          <ArrowUpRight size={12} aria-hidden="true" />
        </a>
      </div>
      <SystemVisual />
      <div className="hero-bottom">
        <a href="#work">
          <ArrowDown size={14} aria-hidden="true" />
          SCROLL TO EXPLORE
        </a>
        <span>GOOD INTERFACES. SOLID FOUNDATIONS.</span>
      </div>
    </HeroMotion>
  );
}
