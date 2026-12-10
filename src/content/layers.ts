// The four layers of the hero stack: a full-stack system read top (what
// people use) to bottom (what it connects to). Each layer points at the work
// or skills that back it up.
export type LayerId = "interface" | "app" | "backend" | "integrations";

export interface Layer {
  id: LayerId;
  name: string;
  line: string;
  tools: string;
  href: string;
  /** Applied to the Selected work filter when the layer is picked. */
  filter?: "All work" | "Applications" | "Storefronts";
  color: string;
}

export const layers: Layer[] = [
  {
    id: "interface",
    name: "Interface",
    line: "Responsive front ends people enjoy using.",
    tools: "React, Next.js, TypeScript, CSS",
    href: "#work",
    filter: "All work",
    color: "#F7F7F3",
  },
  {
    id: "app",
    name: "Web apps",
    line: "Dashboards and product apps with real state.",
    tools: "React, Redux, TypeScript, Polaris",
    href: "#work",
    filter: "Applications",
    color: "#2F45E8",
  },
  {
    id: "backend",
    name: "Backend & APIs",
    line: "Business logic and the APIs that serve it.",
    tools: "Laravel, PHP, REST, GraphQL",
    href: "#expertise",
    color: "#3B404B",
  },
  {
    id: "integrations",
    name: "Integrations",
    line: "Auth, webhooks and third-party platforms.",
    tools: "OAuth, webhooks, Shopify and other APIs",
    href: "#expertise",
    color: "#16181D",
  },
];

export const FILTER_EVENT = "portfolio:filter";
