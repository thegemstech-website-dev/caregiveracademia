"use client";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Action } from "./ui";

/** Shown when the CMS cannot be reached. The visitor can try again. */
export function Problem({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="wrap section cms-empty is-problem" role="alert">
      <h1>This page couldn’t load just now</h1>
      <p>Our content service didn’t answer in time. Please try again in a moment.</p>
      <div className="actions justify-center">
        <button type="button" className="btn" onClick={() => retry()}>
          <RotateCcw size={18} />
          Try again
        </button>
        <Action href="/contact">Contact Butwal</Action>
      </div>
    </div>
  );
}
