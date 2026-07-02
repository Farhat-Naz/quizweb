import { NextResponse } from "next/server";
import { getQuestions, addQuestion } from "@/lib/store";
import { validateQuestionInput } from "@/lib/validate";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const questions = await getQuestions();
  return NextResponse.json(questions);
}

export async function POST(request: Request) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const input = validateQuestionInput(body);
  if (!input) {
    return NextResponse.json(
      { error: "Invalid question data" },
      { status: 400 }
    );
  }
  const question = await addQuestion(input);
  return NextResponse.json(question, { status: 201 });
}
