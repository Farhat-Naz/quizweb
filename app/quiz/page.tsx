"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Question } from "@/lib/types";

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];
const SECONDS_PER_QUESTION = 30;
const TIMED_OUT = -1;
const GENERAL = "General";

export default function QuizPage() {
  const [allQuestions, setAllQuestions] = useState<Question[] | null>(null);
  const [error, setError] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);

  const loadQuestions = () => {
    setAllQuestions(null);
    setError(false);
    setStarted(false);
    setFinished(false);
    fetch("/api/questions", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: Question[]) => setAllQuestions(data))
      .catch(() => setError(true));
  };

  useEffect(loadQuestions, []);

  const answered = selected !== null;

  // Countdown while a question is on screen and not yet answered.
  useEffect(() => {
    if (!started || finished || answered) return;
    if (timeLeft <= 0) {
      setSelected(TIMED_OUT);
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [started, finished, answered, timeLeft]);

  const startQuiz = (category: string | null) => {
    if (!allQuestions) return;
    const pool = category
      ? allQuestions.filter((q) => (q.category ?? GENERAL) === category)
      : allQuestions;
    setQuestions(shuffle(pool));
    setCurrent(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
    setTimeLeft(SECONDS_PER_QUESTION);
    setStarted(true);
  };

  if (error) {
    return (
      <p className="py-20 text-center text-slate-600">
        Could not load questions.{" "}
        <button onClick={loadQuestions} className="font-semibold text-indigo-600 hover:underline">
          Try again
        </button>
      </p>
    );
  }

  if (!allQuestions) {
    return (
      <p className="animate-pulse py-20 text-center text-slate-500">
        Loading quiz…
      </p>
    );
  }

  if (allQuestions.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg text-slate-600">No questions yet.</p>
        <Link
          href="/admin"
          className="mt-4 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
        >
          Add some questions
        </Link>
      </div>
    );
  }

  if (!started) {
    const counts = new Map<string, number>();
    for (const q of allQuestions) {
      const cat = q.category ?? GENERAL;
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    const categories = [...counts.entries()].sort((a, b) =>
      a[0].localeCompare(b[0])
    );

    return (
      <div className="animate-pop-in mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Ready to start?
        </h1>
        <p className="mt-2 text-slate-600">
          Pick a subject, or take everything at once. You have{" "}
          <span className="font-semibold text-indigo-700">
            {SECONDS_PER_QUESTION} seconds
          </span>{" "}
          per question.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <button
            onClick={() => startQuiz(null)}
            className="rounded-2xl bg-indigo-600 p-6 text-left text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700"
          >
            <span className="text-2xl">🎯</span>
            <span className="mt-2 block text-lg font-bold">All subjects</span>
            <span className="text-sm text-indigo-200">
              {allQuestions.length} question
              {allQuestions.length === 1 ? "" : "s"}
            </span>
          </button>
          {categories.map(([category, count]) => (
            <button
              key={category}
              onClick={() => startQuiz(category)}
              className="rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <span className="text-2xl">📘</span>
              <span className="mt-2 block text-lg font-bold text-slate-900">
                {category}
              </span>
              <span className="text-sm text-slate-500">
                {count} question{count === 1 ? "" : "s"}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (finished) {
    const score = answers.filter(
      (a, i) => a === questions[i].correctIndex
    ).length;
    const percent = Math.round((score / questions.length) * 100);
    const message =
      percent === 100
        ? "Perfect score! 🏆"
        : percent >= 70
          ? "Great job! 🎉"
          : percent >= 40
            ? "Good effort — keep practicing! 💪"
            : "Keep studying, you'll get there! 📚";

    return (
      <div className="animate-pop-in mx-auto max-w-2xl">
        <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">
            Quiz complete
          </p>
          <p className="mt-4 text-6xl font-extrabold text-slate-900">
            {score}
            <span className="text-2xl font-semibold text-slate-400">
              {" "}
              / {questions.length}
            </span>
          </p>
          <p className="mt-2 text-lg text-slate-600">{message}</p>
          <div className="mx-auto mt-6 h-3 w-full max-w-sm overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700"
              style={{ width: `${percent}%` }}
            />
          </div>
          <button
            onClick={() => setStarted(false)}
            className="mt-8 rounded-xl bg-indigo-600 px-8 py-3 font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700"
          >
            Try Again
          </button>
        </div>

        <h2 className="mt-10 mb-4 text-lg font-bold text-slate-900">
          Review your answers
        </h2>
        <ul className="space-y-4">
          {questions.map((q, i) => {
            const correct = answers[i] === q.correctIndex;
            const timedOut = answers[i] === TIMED_OUT;
            return (
              <li
                key={q.id}
                className={`rounded-xl border bg-white p-5 shadow-sm ${
                  correct ? "border-emerald-200" : "border-rose-200"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-xl">
                    {correct ? "✅" : timedOut ? "⏰" : "❌"}
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900">{q.question}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Your answer:{" "}
                      <span
                        className={
                          correct
                            ? "font-medium text-emerald-700"
                            : "font-medium text-rose-700"
                        }
                      >
                        {timedOut ? "None — time ran out" : q.options[answers[i]]}
                      </span>
                    </p>
                    {!correct && (
                      <p className="text-sm text-slate-600">
                        Correct answer:{" "}
                        <span className="font-medium text-emerald-700">
                          {q.options[q.correctIndex]}
                        </span>
                      </p>
                    )}
                    {q.explanation && (
                      <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                        💡 {q.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const question = questions[current];
  const isLast = current === questions.length - 1;
  const timedOut = selected === TIMED_OUT;
  const timerDanger = timeLeft <= 10;

  const handleNext = () => {
    if (selected === null) return;
    setAnswers([...answers, selected]);
    setSelected(null);
    setTimeLeft(SECONDS_PER_QUESTION);
    if (isLast) {
      setFinished(true);
    } else {
      setCurrent(current + 1);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between text-sm font-semibold text-slate-500">
        <span>
          Question {current + 1} of {questions.length}
          {question.category && (
            <span className="ml-2 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs text-indigo-700">
              {question.category}
            </span>
          )}
        </span>
        <span
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 tabular-nums ${
            answered
              ? "bg-slate-100 text-slate-400"
              : timerDanger
                ? "animate-pulse bg-rose-100 text-rose-700"
                : "bg-indigo-100 text-indigo-700"
          }`}
        >
          ⏱ {answered ? "—" : `${timeLeft}s`}
        </span>
      </div>
      <div className="mb-8 h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
          style={{ width: `${((current + (answered ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      <div
        key={question.id}
        className="animate-pop-in rounded-2xl border border-slate-100 bg-white p-8 shadow-sm"
      >
        <h2 className="text-2xl font-bold leading-snug text-slate-900">
          {question.question}
        </h2>

        <div className="mt-6 space-y-3">
          {question.options.map((option, i) => {
            const isCorrect = i === question.correctIndex;
            const isSelected = i === selected;
            let style =
              "border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50";
            if (answered) {
              if (isCorrect) {
                style = "border-emerald-400 bg-emerald-50";
              } else if (isSelected) {
                style = "border-rose-400 bg-rose-50";
              } else {
                style = "border-slate-200 bg-white opacity-60";
              }
            }
            return (
              <button
                key={i}
                onClick={() => !answered && setSelected(i)}
                disabled={answered}
                className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition ${style} ${
                  answered ? "cursor-default" : "cursor-pointer"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                    answered && isCorrect
                      ? "bg-emerald-500 text-white"
                      : answered && isSelected
                        ? "bg-rose-500 text-white"
                        : "bg-indigo-100 text-indigo-700"
                  }`}
                >
                  {answered && isCorrect
                    ? "✓"
                    : answered && isSelected
                      ? "✗"
                      : OPTION_LABELS[i]}
                </span>
                <span className="font-medium text-slate-800">{option}</span>
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="animate-pop-in mt-6">
            <p
              className={`font-semibold ${
                selected === question.correctIndex
                  ? "text-emerald-600"
                  : "text-rose-600"
              }`}
            >
              {selected === question.correctIndex
                ? "Correct! 🎉"
                : timedOut
                  ? "⏰ Time's up! The correct answer is highlighted."
                  : "Not quite — the correct answer is highlighted."}
            </p>
            {question.explanation && (
              <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                💡 {question.explanation}
              </p>
            )}
            <button
              onClick={handleNext}
              className="mt-5 w-full rounded-xl bg-indigo-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700"
            >
              {isLast ? "See Results →" : "Next Question →"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
