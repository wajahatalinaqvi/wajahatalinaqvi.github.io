import Image from "next/image";
import { Github, Linkedin } from "lucide-react";
import { profile } from "@/content/profile";
import { HeroMotion } from "@/components/animations/HeroMotion";
import { StackStage } from "@/components/sections/StackStage";

export function Hero() {
  return (
    <HeroMotion>
      <div className="stack-copy">
        <p className="stack-hello" data-hero>
          <Image
            className="stack-avatar"
            src="/images/wajahat-naqvi.webp"
            alt=""
            width={88}
            height={88}
            priority
          />
          <span>
            Hi, I’m Wajahat Naqvi.
            <br />
            Full-stack developer, Lahore.
          </span>
        </p>
        <h1 id="hero-heading" className="stack-title">
          {/* The visible words are split into animated letters, so screen
              readers get the sentence from the hidden copy instead. */}
          <span className="stack-title-wide" aria-hidden="true">
            Interface
          </span>{" "}
          <span className="stack-title-narrow" aria-hidden="true">
            to infrastructure.
          </span>
          <span className="sr-only">
            Interface to infrastructure. Wajahat Naqvi, full-stack developer.
          </span>
        </h1>
        <p className="stack-lede" data-hero>
          I build web applications end to end: React and Next.js front ends,
          Laravel and PHP back ends, and the APIs and integrations that connect
          them.
        </p>
        <div className="stack-actions" data-hero>
          <a className="button button-primary" href="#work" data-magnetic>
            <span data-magnetic-content>See my work</span>
          </a>
          <a className="button button-secondary" href="#contact" data-magnetic>
            <span data-magnetic-content>Start a project</span>
          </a>
          <span className="stack-socials">
            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <Github size={18} aria-hidden="true" />
            </a>
            <a
              href={profile.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
            >
              <Linkedin size={18} aria-hidden="true" />
            </a>
          </span>
        </div>
      </div>
      <StackStage />
    </HeroMotion>
  );
}
