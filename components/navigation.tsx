"use client";
import { HeaderProfile } from "@/components/account/header-profile";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Plus,
  Menu,
  X,
  MessageCircle,
  ExternalLink,
  ArrowRight,
  ChevronRight,
  House,
  GraduationCap,
  Wallet,
  ClipboardCheck,
  Users,
  BookOpen,
  Phone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Action, Brand } from "./ui";
import { useSite } from "./site";
import { apply } from "@/lib/courses";

const icons: Record<string, LucideIcon> = {
  home: House,
  courses: GraduationCap,
  fees: Wallet,
  admissions: ClipboardCheck,
  about: Users,
  resources: BookOpen,
  contact: Phone,
};

function Links({
  mobile = false,
  close,
}: {
  mobile?: boolean;
  close: () => void;
}) {
  const { nav } = useSite();
  const path = usePathname().replace(/\/$/, "") || "/";
  const [opened, change] = useState("");
  const container = useRef<HTMLElement>(null);
  useEffect(() => {
    function dismiss(e: Event) {
      if (!container.current?.contains(e.target as Node)) change("");
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);
  return (
    <nav
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
      ref={container}
      className={mobile ? "mobile-links" : "main-nav"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && opened) {
          e.preventDefault();
          container.current
            ?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')
            ?.focus();
          change("");
        }
      }}
    >
      {nav.map((item) => {
        const active =
          item.path === path ||
          !!item.links?.some(
            ({ path: url }) => path === url || path.startsWith(url + "/"),
          );
        const open = opened === item.name;
        const id = (mobile ? "drawer-" : "nav-") + item.name;
        const select = () => {
          change("");
          close();
        };
        return (
          <div className={"nav-item " + (active ? "active" : "")} key={id}>
            <div className="nav-line">
              <Link
                href={item.path}
                aria-current={item.path === path ? "page" : undefined}
                aria-expanded={item.links ? open : undefined}
                aria-controls={item.links ? id : undefined}
                onClick={(e) => {
                  // A label with a menu opens the menu; its page is listed inside.
                  if (item.links) {
                    e.preventDefault();
                    change(open ? "" : item.name);
                  } else select();
                }}
              >
                {mobile && <NavIcon name={item.name} />}
                <span>{item.name}</span>
                {mobile && !item.links && (
                  <ChevronRight className="chev" size={17} aria-hidden />
                )}
              </Link>
              {item.links && (
                <button
                  onClick={() => change(open ? "" : item.name)}
                  aria-label={item.name + " menu"}
                  aria-controls={id}
                  aria-expanded={open}
                >
                  <span className="plus" aria-hidden>
                    <Plus size={11} strokeWidth={2.4} />
                  </span>
                </button>
              )}
            </div>
            {item.links && (
              <div id={id} hidden={!open} className="flyout">
                {!mobile && (
                  <p className="flyout-label" aria-hidden>
                    {item.name}
                  </p>
                )}
                {!item.links.some(({ path: url }) => url === item.path) && (
                  <Link href={item.path} onClick={select} className="flyout-home">
                    <span>{item.name} overview</span> <ArrowRight size={15} />
                  </Link>
                )}
                {item.links.map(({ name, path: url }) =>
                  url.startsWith("http") ? (
                    <a
                      key={url}
                      href={url}
                      onClick={select}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>{name}</span> <ExternalLink size={15} />
                    </a>
                  ) : (
                    <Link href={url} key={url} onClick={select}>
                      <span>{name}</span> <ArrowRight size={15} />
                    </Link>
                  ),
                )}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function NavIcon({ name }: { name: string }) {
  const Icon = icons[name.toLowerCase()] ?? Sparkles;
  return (
    <span className="nav-icon" aria-hidden>
      <Icon size={19} />
    </span>
  );
}

export function Header() {
  const { shared } = useSite();
  // CMS spots on the Site details page: "Header" (logo tag, then the bullets:
  // menu label, Sign in, its hint, Logout) and "Phone menu card".
  const menuLabel = shared?.["header"]?.list[0] ?? "";
  const card = shared?.["phone menu card"];
  const drawer = useRef<HTMLDialogElement>(null);
  const close = () => drawer.current?.close();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <header className="site-head" data-scrolled={scrolled || undefined}>
      <div className="wrap head-row">
        <Brand />
        <Links close={close} />
        <HeaderProfile />
        <button
          className="menu-trigger"
          aria-haspopup="dialog"
          aria-label="Open menu"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu size={22} />
        </button>
        <dialog
          className="drawer"
          ref={drawer}
          aria-label="Navigation menu"
          onClick={(e) => {
            if (e.target === drawer.current) close();
          }}
        >
          <div className="drawer-inner">
            <div className="drawer-head">
              <Brand onNavigate={close} />
              <button
                className="iconbtn"
                onClick={close}
                aria-label="Close menu"
              >
                <X />
              </button>
            </div>
            <div className="drawer-body">
              <HeaderProfile mobile onNavigate={close} />
              {menuLabel ? <p className="drawer-label">{menuLabel}</p> : null}
              <Links close={close} mobile />
            </div>
            {card?.title ? (
              <div className="drawer-foot">
                <div className="drawer-card">
                  <p className="drawer-card-title">{card.title}</p>
                  {card.text ? <p className="drawer-card-text">{card.text}</p> : null}
                  {card.links.map((l) => (
                    <Link key={l.href} onClick={close} className="btn" href={l.href}>
                      <MessageCircle size={18} />
                      {l.label}
                      <ArrowRight size={17} />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </dialog>
      </div>
    </header>
  );
}
export function MobileActions() {
  const route = usePathname();
  const path = route.replace(/\/$/, "") || "/";
  const [visible, setVisible] = useState(false);
  const { bySlug, ask, shared } = useSite();
  const course = bySlug(path.split("/")[2]);
  // Button wording from the CMS spot "Site details · Mobile buttons".
  const [chat = "", applyLabel = ""] = shared?.["mobile buttons"]?.list ?? [];
  useEffect(() => {
    const update = () => {
      const intro = document.querySelector("[data-intro]");
      const footer = document.querySelector("footer");
      setVisible(
        !!intro &&
          intro.getBoundingClientRect().bottom <= 76 &&
          (!footer || footer.getBoundingClientRect().top > window.innerHeight),
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [route]);
  if (!visible || (!course && !["/", "/courses", "/fees"].includes(path)))
    return null;
  return (
    <div className="bottom-actions">
      <Action className="btn outline" href={ask(course)}>
        <span className="bottom-icon" aria-hidden>
          <MessageCircle size={16} />
        </span>
        {chat}
      </Action>
      <Action className="btn" href={apply(course)}>
        {applyLabel}
        <span className="bottom-icon" aria-hidden>
          <ArrowRight size={16} />
        </span>
      </Action>
    </div>
  );
}
