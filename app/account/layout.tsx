import type { Metadata } from "next";
import type { ReactNode } from "react";

/** Customer pages are private: never indexed, never cached by search engines. */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function AccountLayout({ children }: { children: ReactNode }) {
  return children;
}
