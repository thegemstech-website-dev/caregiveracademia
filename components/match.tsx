"use client";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Columns2,
  Info,
  Lock,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Action } from "./ui";
import { Photo, sizesOf } from "./photo";
import { comparison, detail, price, time } from "@/lib/courses";
import { explain, match, questionsFor, type Answers, type Wording } from "@/lib/match";
import { useSite } from "./site";

const resultSizes = "(min-width: 900px) 420px, 92vw";
const blank: Answers = { who: "", where: "", school: "", budget: "" };

export function Matcher({ wording, note }: { wording?: Wording; note?: string }) {
  const { courses } = useSite();
  const questions = questionsFor(courses, wording);
  const [step, go] = useState(0);
  const [back, turn] = useState(false);
  const [answers, set] = useState(blank);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const done = step === questions.length;
  const question = questions[step];

  useEffect(() => {
    // Keep keyboard and screen reader users with the new question.
    if (moved.current) heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    // Fetch the possible results early, so the photo is ready to be revealed.
    if (step !== questions.length - 1) return;
    for (const o of question.options) {
      const [first] = match(courses, { ...answers, [question.id]: o.value });
      if (first?.image)
        preload(first.image, {
          as: "image",
          imageSrcSet: sizesOf(first.image),
          imageSizes: resultSizes,
        });
    }
  }, [step, questions.length, question, courses, answers]);
  function move(next: number) {
    moved.current = true;
    turn(next < step);
    go(next);
  }
  function choose(value: string) {
    set((prev) => ({ ...prev, [question.id]: value }));
    move(step + 1);
  }

  return (
    <section className="matcher-band" id="match" aria-label="Find your course">
      <div className="wrap">
        <div className="matcher">
          <div className="matcher-top">
            <span>
              {done
                ? "Your match"
                : "Question " + (step + 1) + " of " + questions.length}
            </span>
            <div className="matcher-bar" aria-hidden>
              {questions.map((q, i) => (
                <i key={q.id} className={i < step ? "full" : ""} />
              ))}
            </div>
            {step > 0 && (
              <button
                className="link"
                onClick={() => {
                  if (done) set(blank);
                  move(done ? 0 : step - 1);
                }}
              >
                {done ? <RotateCcw size={16} /> : <ArrowLeft size={17} />}
                {done ? "Start again" : "Back"}
              </button>
            )}
          </div>
          {done ? (
            <Result answers={answers} heading={heading} />
          ) : (
            <div
              className={"matcher-step slide " + (back ? "back" : "")}
              key={question.id}
            >
              <h2 ref={heading} tabIndex={-1}>
                {question.title}
              </h2>
              <div className="options">
                {question.options.map((o, i) => (
                  <button key={o.name} onClick={() => choose(o.value)}>
                    <span className="option-key" aria-hidden>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="option-name">{o.name}</span>
                    <span className="option-go" aria-hidden>
                      <ArrowRight size={17} />
                    </span>
                  </button>
                ))}
              </div>
              <p className="fine matcher-note">
                <Lock size={14} aria-hidden />
                {note}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Result({
  answers,
  heading,
}: {
  answers: Answers;
  heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { ask, courses, year } = useSite();
  const [first, second] = match(courses, answers);
  const { good, check } = explain(first, answers);
  return (
    <div className="matcher-result">
      <div className="result-photo">
        <Photo src={first.image} alt={first.alt} sizes={resultSizes} />
        <span className="result-ribbon">
          <Sparkles size={15} aria-hidden />
          Best match
        </span>
      </div>
      <div className="result-body">
        <h2 ref={heading} tabIndex={-1}>
          {first.title}
        </h2>
        <p className="matcher-facts">
          <span className="fact-chip">
            <Clock3 size={15} aria-hidden />
            <strong>{time(first)}</strong>
          </span>
          <span className="fact-chip">
            <Wallet size={15} aria-hidden />
            <strong>{price(first)}</strong>
          </span>
          <span className="fact-note">{year} published fee</span>
        </p>
        <ul className="reasons">
          {good.map((text) => (
            <li key={text}>
              <span className="reason-icon">
                <Check size={14} aria-hidden />
              </span>
              {text}
            </li>
          ))}
          {check.map((text) => (
            <li key={text} className="caution">
              <span className="reason-icon">
                <Info size={14} aria-hidden />
              </span>
              {text}
            </li>
          ))}
        </ul>
        <div className="actions">
          <Action href={detail(first)} className="btn">
            View course
            <span className="btn-go">
              <ArrowRight size={17} />
            </span>
          </Action>
          <Action href={ask(first)} className="result-chat">
            <MessageCircle size={18} />
            Ask on WhatsApp
          </Action>
        </div>
        {second && (
          <div className="also">
            <span className="also-label">Also worth a look</span>
            <Action href={detail(second)} className="also-chip">
              {second.short}
              <ArrowRight size={15} />
            </Action>
            <Action href={comparison([first, second])} className="also-chip">
              <Columns2 size={15} />
              Compare both
            </Action>
          </div>
        )}
      </div>
    </div>
  );
}
