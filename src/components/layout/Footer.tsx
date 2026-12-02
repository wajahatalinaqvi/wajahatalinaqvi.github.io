import { ArrowUp } from "lucide-react";
import Link from "next/link";
import { profile } from "@/content/profile";
import { FooterSignature } from "@/components/animations/FooterSignature";

export function Footer() {
  return (
    <footer className="site-footer-wrap">
      <FooterSignature text="Wajahat Naqvi" />
      <div className="site-footer container">
        <Link href="/" className="footer-name">
          Wajahat Naqvi<span>Full-Stack Developer</span>
        </Link>
        <p>© {new Date().getUTCFullYear()} · Built with intention.</p>
        <div className="footer-links">
          <Link href="/blog/">Blog</Link>
          <a href="/blog/rss.xml">RSS</a>
          <a href={profile.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a href="#top" aria-label="Back to top" className="back-top">
            <ArrowUp size={17} />
          </a>
        </div>
      </div>
    </footer>
  );
}
