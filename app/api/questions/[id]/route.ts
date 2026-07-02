import { NextResponse } from "next/server";
import { updateQuestion, deleteQuestion } from "@/lib/store";
import { validateQuestionInput } from "@/lib/validate";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const input = validateQuestionInput(body);
  if (!input) {
    return NextResponse.json(
      { error: "Invalid question data" },
      { status: 400 }
    );
  }
  const question = await updateQuestion(id, input);
  if (!question) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }
  return NextResponse.json(question);
}

export async function DELETE(request: Request, { params }: Params) {
  if (!isAuthed(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const deleted = await deleteQuestion(id);
  if (!deleted) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
