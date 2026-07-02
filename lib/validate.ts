import type { QuestionInput } from "./types";

export function validateQuestionInput(body: unknown): QuestionInput | null {
  const b = body as Partial<QuestionInput>;
  if (
    typeof b?.question !== "string" ||
    b.question.trim() === "" ||
    !Array.isArray(b.options) ||
    b.options.length < 2 ||
    b.options.some((o) => typeof o !== "string" || o.trim() === "") ||
    typeof b.correctIndex !== "number" ||
    b.correctIndex < 0 ||
    b.correctIndex >= b.options.length
  ) {
    return null;
  }
  return {
    question: b.question.trim(),
    options: b.options.map((o) => o.trim()),
    correctIndex: b.correctIndex,
    explanation:
      typeof b.explanation === "string" && b.explanation.trim() !== ""
        ? b.explanation.trim()
        : undefined,
    category:
      typeof b.category === "string" && b.category.trim() !== ""
        ? b.category.trim()
        : undefined,
  };
}
