import { message, type Course } from "./courses";
import { same, type Rich } from "./rich";

export type NavItem = {
  name: string;
  path: string;
  links?: { name: string; path: string }[];
};
export type Person = {
  slug: string;
  name: string;
  role: string;
  image: string;
  bio: Rich[];
};
/** Everything shared across pages. Plain data, so browser code can use it. */
export type SiteData = {
  /** Site-wide wording: the "(page text)" spots of the CMS Site details page. */
  shared?: Record<string, import("./text").Block>;
  branch: {
    name: string;
    /** The site logo from CMS → Theme & Layout. */
    logo: string;
    operator: string;
    /** The operating company's logo from the CMS, or "". */
    operatorLogo: string;
    address: string;
    hours: string;
    closed: string;
    admissions: string;
    support: string;
    email: string;
    map: string;
    portal: string;
    verify: string;
  };
  year: string;
  courses: Course[];
  team: Person[];
  nav: NavItem[];
  legal: { name: string; path: string }[];
  footer: {
    /** The band above the columns: description, title and subtitle in the CMS footer. */
    invite?: { eyebrow: string; title: string; text: string; actions: FooterLink[] };
    /** CMS footer sections in row 1, one list per column, in column order. */
    columns: FooterBlock[][];
    /** Sections in row 2 and below, shown in the bottom bar. */
    bottom: FooterBlock[];
    credit: string;
  };
};
/** A footer link. "Admissions: +977 98…" in the CMS becomes a caption and a value. */
export type FooterLink = { name: string; path: string; caption?: string };
export type FooterBlock =
  | { kind: "logo"; src: string; alt: string }
  | { kind: "title"; text: string }
  | { kind: "text"; text: string }
  | { kind: "links"; heading: string; links: FooterLink[] }
  | { kind: "rich"; nodes: Rich[] }
  | { kind: "social"; links: FooterLink[] };

export const tel = (number: string) => "tel:" + number.replace(/[^\d+]/g, "");
const small = "zero one two three four five six seven eight nine ten".split(
  " ",
);
export const inWords = (n: number) => small[n] || String(n);

export function withHelpers(data: SiteData) {
  const { branch, courses } = data;
  const whatsapp = (text: string) =>
    "https://wa.me/" +
    branch.admissions.replace(/\D/g, "") +
    "?text=" +
    encodeURIComponent(text);
  const bySlug = (slug?: string | null) => courses.find((c) => c.slug === slug);
  return {
    ...data,
    whatsapp,
    bySlug,
    ask: (c?: Course, topic?: string) => whatsapp(message(c, topic)),
    related: (c: Course) => {
      const chosen = c.related
        .map((name) =>
          courses.find((o) =>
            [o.slug, o.short, o.title].some((own) => same(own, name)),
          ),
        )
        .filter((o): o is Course => !!o && o.slug !== c.slug);
      const others = courses.filter((o) => o.slug !== c.slug);
      return [...new Set([...chosen, ...others])].slice(
        0,
        Math.max(2, chosen.length),
      );
    },
  };
}
export type Site = ReturnType<typeof withHelpers>;
