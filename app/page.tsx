import Link from "next/link";
import { getQuestions } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const questions = await getQuestions();

  return (
    <div className="flex flex-col items-center gap-12 py-8 text-center">
      <div className="animate-pop-in flex flex-col items-center gap-5">
        <span className="rounded-full bg-indigo-100 px-4 py-1.5 text-sm font-semibold text-indigo-700">
          {questions.length} question{questions.length === 1 ? "" : "s"} ready
        </span>
        <h1 className="max-w-2xl text-5xl font-extrabold tracking-tight text-slate-900">
          Learn faster with{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            interactive quizzes
          </span>
        </h1>
        <p className="max-w-xl text-lg text-slate-600">
          Take quizzes with instant feedback and explanations, or build your
          own question bank for your students in minutes.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-4">
          <Link
            href="/quiz"
            className="rounded-xl bg-indigo-600 px-8 py-3.5 text-base font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 hover:shadow-indigo-600/40"
          >
            Start Quiz →
          </Link>
          <Link
            href="/admin"
            className="rounded-xl border border-slate-200 bg-white px-8 py-3.5 text-base font-semibold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700"
          >
            Manage Questions
          </Link>
        </div>
      </div>

      <div className="grid w-full gap-5 sm:grid-cols-3">
        {[
          {
            icon: "⚡",
            title: "Instant feedback",
            text: "See right away whether an answer is correct, with optional explanations.",
          },
          {
            icon: "✏️",
            title: "Easy to manage",
            text: "Add, edit, and delete questions from a simple admin page — no code needed.",
          },
          {
            icon: "📊",
            title: "Score summary",
            text: "Get a full results breakdown at the end of every quiz attempt.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="animate-pop-in rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm"
          >
            <div className="text-3xl">{f.icon}</div>
            <h3 className="mt-3 font-bold text-slate-900">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {f.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
