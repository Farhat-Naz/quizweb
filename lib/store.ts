import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Question, QuestionInput } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "questions.json");

const SEED_QUESTIONS: Question[] = [
  {
    id: "seed-1",
    question: "What is the capital of France?",
    options: ["Berlin", "Madrid", "Paris", "Rome"],
    correctIndex: 2,
    explanation: "Paris has been the capital of France since 987 AD.",
    category: "Geography",
  },
  {
    id: "seed-2",
    question: "Which planet is known as the Red Planet?",
    options: ["Venus", "Mars", "Jupiter", "Saturn"],
    correctIndex: 1,
    explanation: "Mars appears red because of iron oxide (rust) on its surface.",
    category: "Science",
  },
  {
    id: "seed-3",
    question: "What is 12 × 8?",
    options: ["84", "92", "96", "104"],
    correctIndex: 2,
    category: "Math",
  },
  {
    id: "seed-4",
    question: "Who wrote 'Romeo and Juliet'?",
    options: [
      "Charles Dickens",
      "William Shakespeare",
      "Jane Austen",
      "Mark Twain",
    ],
    correctIndex: 1,
    category: "English",
  },
  {
    id: "seed-5",
    question: "What gas do plants absorb from the atmosphere?",
    options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
    correctIndex: 2,
    explanation: "Plants use carbon dioxide during photosynthesis to make food.",
    category: "Science",
  },
];

async function ensureFile(): Promise<void> {
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(SEED_QUESTIONS, null, 2));
  }
}

export async function getQuestions(): Promise<Question[]> {
  await ensureFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  return JSON.parse(raw) as Question[];
}

async function saveQuestions(questions: Question[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(questions, null, 2));
}

export async function addQuestion(input: QuestionInput): Promise<Question> {
  const questions = await getQuestions();
  const question: Question = { ...input, id: randomUUID() };
  questions.push(question);
  await saveQuestions(questions);
  return question;
}

export async function updateQuestion(
  id: string,
  input: QuestionInput
): Promise<Question | null> {
  const questions = await getQuestions();
  const index = questions.findIndex((q) => q.id === id);
  if (index === -1) return null;
  questions[index] = { ...input, id };
  await saveQuestions(questions);
  return questions[index];
}

export async function deleteQuestion(id: string): Promise<boolean> {
  const questions = await getQuestions();
  const filtered = questions.filter((q) => q.id !== id);
  if (filtered.length === questions.length) return false;
  await saveQuestions(filtered);
  return true;
}
