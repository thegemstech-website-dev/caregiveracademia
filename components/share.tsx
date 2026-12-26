"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Mail, MessageCircle, Share2, X } from "lucide-react";

/** Facebook's mark, which lucide does not include. */
function Facebook() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden>
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z" />
    </svg>
  );
}

/** Messenger's mark. */
function Messenger() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden>
      <path d="M12 2.5C6.6 2.5 2.5 6.4 2.5 11.6c0 2.7 1.1 5.1 3 6.7v3.2l2.9-1.6c1.1.3 2.3.5 3.6.5 5.4 0 9.5-3.9 9.5-9.1S17.4 2.5 12 2.5Zm1 12.2-2.4-2.6-4.7 2.6 5.2-5.5 2.5 2.6 4.6-2.6-5.2 5.5Z" />
    </svg>
  );
}

/**
 * Share this page. Phones open their own share sheet; elsewhere a small menu
 * offers WhatsApp, Facebook, email and copying the link.
 */
export function Share({
  title,
  text = "",
  heading = "Share this page",
}: {
  title: string;
  text?: string;
  heading?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const url = () => location.href.split("#")[0];
  async function share() {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, text, url: url() });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    setOpen((v) => !v);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link", url());
    }
  }
  /** Phones open the Messenger app; computers copy the link and open messenger.com. */
  async function messenger() {
    if (matchMedia("(pointer: coarse)").matches) {
      location.href = "fb-messenger://share/?link=" + encodeURIComponent(url());
      setOpen(false);
      return;
    }
    try {
      await navigator.clipboard.writeText(url());
      setNote("Link copied. Paste it into a Messenger chat.");
      setTimeout(() => setNote(""), 4000);
    } catch {}
    window.open("https://www.messenger.com/", "_blank", "noopener,noreferrer");
  }
  const go = (href: string) => {
    window.open(href, "_blank", "noopener,noreferrer");
    setOpen(false);
  };
  const line = (text ? title + " – " + text : title) + " ";
  return (
    <div className={"share" + (open ? " is-open" : "")} ref={box}>
      <button
        type="button"
        className="share-button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={share}
      >
        <Share2 size={17} aria-hidden />
        Share
      </button>
      {open && (
        <div className="share-menu" role="menu" aria-label={"Share " + title}>
          <div className="share-menu-head">
            <strong>{heading}</strong>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={15} />
            </button>
          </div>
          <button
            type="button"
            role="menuitem"
            className="is-whatsapp"
            onClick={() => go("https://wa.me/?text=" + encodeURIComponent(line + url()))}
          >
            <span>
              <MessageCircle size={17} aria-hidden />
            </span>
            WhatsApp
          </button>
          <button
            type="button"
            role="menuitem"
            className="is-facebook"
            onClick={() =>
              go("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url()))
            }
          >
            <span>
              <Facebook />
            </span>
            Facebook
          </button>
          <button type="button" role="menuitem" className="is-messenger" onClick={messenger}>
            <span>
              <Messenger />
            </span>
            Messenger
          </button>
          <button
            type="button"
            role="menuitem"
            className="is-email"
            onClick={() =>
              go(
                "mailto:?subject=" +
                  encodeURIComponent(title) +
                  "&body=" +
                  encodeURIComponent(line + url()),
              )
            }
          >
            <span>
              <Mail size={17} aria-hidden />
            </span>
            Email
          </button>
          <button type="button" role="menuitem" className="is-copy" onClick={copy}>
            <span>{copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}</span>
            {copied ? "Link copied" : "Copy link"}
          </button>
          {note && (
            <p className="share-note" role="status">
              {note}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** X's mark. */
function XMark() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden>
      <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
    </svg>
  );
}
/** LinkedIn's mark. */
function LinkedIn() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden>
      <path d="M6.9 8.8H3.6V20h3.3V8.8ZM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8ZM20.4 13.6c0-3-1.6-5-4.3-5-1.5 0-2.5.8-2.9 1.6V8.8h-3.2V20h3.3v-5.6c0-1.5.3-2.9 2.1-2.9 1.8 0 1.8 1.7 1.8 3V20h3.3v-6.4Z" />
    </svg>
  );
}

/**
 * Share buttons always on show: WhatsApp, Facebook, Messenger, X, LinkedIn,
 * email and copy link. Used on CMS pages, posts and listings.
 */
export function ShareBar({ title, label = "Share" }: { title: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const url = () => location.href.split("#")[0];
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");
  const enc = encodeURIComponent;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link", url());
    }
  }
  async function messenger() {
    if (matchMedia("(pointer: coarse)").matches) {
      location.href = "fb-messenger://share/?link=" + enc(url());
      return;
    }
    try {
      await navigator.clipboard.writeText(url());
      setNote("Link copied. Paste it into a Messenger chat.");
      setTimeout(() => setNote(""), 4000);
    } catch {}
    open("https://www.messenger.com/");
  }
  const items = [
    { name: "WhatsApp", cls: "is-whatsapp", icon: <MessageCircle size={17} aria-hidden />, act: () => open("https://wa.me/?text=" + enc(title + " " + url())) },
    { name: "Facebook", cls: "is-facebook", icon: <Facebook />, act: () => open("https://www.facebook.com/sharer/sharer.php?u=" + enc(url())) },
    { name: "Messenger", cls: "is-messenger", icon: <Messenger />, act: messenger },
    { name: "X", cls: "is-x", icon: <XMark />, act: () => open("https://twitter.com/intent/tweet?text=" + enc(title) + "&url=" + enc(url())) },
    { name: "LinkedIn", cls: "is-linkedin", icon: <LinkedIn />, act: () => open("https://www.linkedin.com/sharing/share-offsite/?url=" + enc(url())) },
    { name: "Email", cls: "is-email", icon: <Mail size={17} aria-hidden />, act: () => { location.href = "mailto:?subject=" + enc(title) + "&body=" + enc(title + " " + url()); } },
  ];
  return (
    <div className="share-bar">
      {label && <span className="share-bar-label">{label}</span>}
      <div className="share-bar-list">
        {items.map((i) => (
          <button key={i.name} type="button" className={i.cls} onClick={i.act} aria-label={"Share on " + i.name} title={i.name}>
            {i.icon}
          </button>
        ))}
        <button type="button" className={"is-copy" + (copied ? " is-done" : "")} onClick={copy} aria-label="Copy link" title="Copy link">
          {copied ? <Check size={17} aria-hidden /> : <Link2 size={17} aria-hidden />}
        </button>
      </div>
      <span className="share-bar-note" role="status">
        {copied ? "Link copied" : note}
      </span>
    </div>
  );
}
