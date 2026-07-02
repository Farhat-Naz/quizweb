"use client";

import { useEffect, useState } from "react";
import type { Question } from "@/lib/types";

interface FormState {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: string;
}

const EMPTY_FORM: FormState = {
  question: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  explanation: "",
  category: "",
};

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = async () => {
    const res = await fetch("/api/questions", { cache: "no-store" });
    setQuestions(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { authed: boolean }) => setAuthed(data.authed))
      .catch(() => setAuthed(false));
    refresh();
  }, []);

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 2500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(false);
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setAuthed(true);
      setPassword("");
    } else {
      setLoginError(true);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    setAuthed(false);
  };

  const startEdit = (q: Question) => {
    setEditingId(q.id);
    setForm({
      question: q.question,
      options:
        q.options.length >= 4
          ? [...q.options]
          : [...q.options, ...Array(4 - q.options.length).fill("")],
      correctIndex: q.correctIndex,
      explanation: q.explanation ?? "",
      category: q.category ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = form.options.map((o) => o.trim()).filter((o) => o !== "");
    const correctOption = form.options[form.correctIndex]?.trim();
    if (form.question.trim() === "" || options.length < 2) {
      flash("⚠️ Enter a question and at least 2 options.");
      return;
    }
    if (!correctOption) {
      flash("⚠️ The correct answer can't be an empty option.");
      return;
    }
    const payload = {
      question: form.question,
      options,
      correctIndex: options.indexOf(correctOption),
      explanation: form.explanation,
      category: form.category,
    };
    setSaving(true);
    const res = await fetch(
      editingId ? `/api/questions/${editingId}` : "/api/questions",
      {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setSaving(false);
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (!res.ok) {
      flash("⚠️ Could not save the question.");
      return;
    }
    flash(editingId ? "✅ Question updated." : "✅ Question added.");
    cancelEdit();
    refresh();
  };

  const handleDelete = async (q: Question) => {
    if (!window.confirm(`Delete this question?\n\n"${q.question}"`)) return;
    const res = await fetch(`/api/questions/${q.id}`, { method: "DELETE" });
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    if (res.ok) {
      if (editingId === q.id) cancelEdit();
      flash("🗑️ Question deleted.");
      refresh();
    } else {
      flash("⚠️ Could not delete the question.");
    }
  };

  const setOption = (index: number, value: string) => {
    const options = [...form.options];
    options[index] = value;
    setForm({ ...form, options });
  };

  if (authed === null) {
    return (
      <p className="animate-pulse py-20 text-center text-slate-500">
        Loading…
      </p>
    );
  }

  if (!authed) {
    return (
      <div className="animate-pop-in mx-auto max-w-sm py-16">
        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
          <div className="text-center text-4xl">🔒</div>
          <h1 className="mt-3 text-center text-2xl font-extrabold text-slate-900">
            Teacher login
          </h1>
          <p className="mt-1 text-center text-sm text-slate-600">
            Enter the admin password to manage questions.
          </p>
          <form onSubmit={handleLogin} className="mt-6">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoFocus
              className="w-full rounded-xl border border-slate-200 p-3 text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            {loginError && (
              <p className="mt-2 text-sm font-medium text-rose-600">
                Wrong password — try again.
              </p>
            )}
            <button
              type="submit"
              className="mt-4 w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700"
            >
              Log In
            </button>
          </form>
        </div>
      </div>
    );
  }

  const existingCategories = [
    ...new Set(
      questions
        .map((q) => q.category)
        .filter((c): c is string => Boolean(c))
    ),
  ].sort();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Manage Questions
          </h1>
          <p className="mt-1 text-slate-600">
            Add new questions or edit existing ones. Changes appear in the
            quiz immediately.
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="shrink-0 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          Log Out
        </button>
      </div>

      {message && (
        <div className="animate-pop-in mt-4 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800">
          {message}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900">
          {editingId ? "✏️ Edit question" : "➕ Add a new question"}
        </h2>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Question
          <textarea
            value={form.question}
            onChange={(e) => setForm({ ...form, question: e.target.value })}
            rows={2}
            placeholder="e.g. What is the largest ocean on Earth?"
            className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-base font-normal text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Subject{" "}
          <span className="font-normal text-slate-500">
            (optional — groups questions into quizzes)
          </span>
          <input
            type="text"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            list="category-suggestions"
            placeholder="e.g. Math, Science, History"
            className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-base font-normal text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
          <datalist id="category-suggestions">
            {existingCategories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>

        <fieldset className="mt-4">
          <legend className="text-sm font-semibold text-slate-700">
            Options{" "}
            <span className="font-normal text-slate-500">
              (select the correct answer)
            </span>
          </legend>
          <div className="mt-1.5 space-y-2.5">
            {form.options.map((option, i) => (
              <div key={i} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="correct"
                  checked={form.correctIndex === i}
                  onChange={() => setForm({ ...form, correctIndex: i })}
                  className="h-4 w-4 accent-indigo-600"
                  title="Mark as correct answer"
                />
                <input
                  type="text"
                  value={option}
                  onChange={(e) => setOption(i, e.target.value)}
                  placeholder={`Option ${String.fromCharCode(65 + i)}${i < 2 ? "" : " (optional)"}`}
                  className={`w-full rounded-xl border p-3 text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 ${
                    form.correctIndex === i && option.trim() !== ""
                      ? "border-emerald-300 bg-emerald-50/50"
                      : "border-slate-200"
                  }`}
                />
              </div>
            ))}
          </div>
        </fieldset>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Explanation{" "}
          <span className="font-normal text-slate-500">(optional)</span>
          <textarea
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            rows={2}
            placeholder="Shown to students after they answer."
            className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-base font-normal text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
        </label>

        <div className="mt-5 flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving
              ? "Saving…"
              : editingId
                ? "Save Changes"
                : "Add Question"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-xl border border-slate-200 px-6 py-3 font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <h2 className="mt-10 mb-4 text-lg font-bold text-slate-900">
        Question bank{" "}
        <span className="font-normal text-slate-500">
          ({questions.length})
        </span>
      </h2>

      {loading ? (
        <p className="animate-pulse text-slate-500">Loading…</p>
      ) : questions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No questions yet — add your first one above.
        </p>
      ) : (
        <ul className="space-y-4">
          {questions.map((q, index) => (
            <li
              key={q.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                editingId === q.id
                  ? "border-indigo-300 ring-2 ring-indigo-100"
                  : "border-slate-100"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900">
                    <span className="mr-2 text-slate-400">{index + 1}.</span>
                    {q.question}
                    {q.category && (
                      <span className="ml-2 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {q.category}
                      </span>
                    )}
                  </p>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {q.options.map((option, i) => (
                      <li
                        key={i}
                        className={`rounded-lg px-3 py-1.5 text-sm ${
                          i === q.correctIndex
                            ? "bg-emerald-100 font-semibold text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {i === q.correctIndex && "✓ "}
                        {option}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && (
                    <p className="mt-2 text-sm text-slate-500">
                      💡 {q.explanation}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => startEdit(q)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(q)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:border-rose-300 hover:text-rose-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
