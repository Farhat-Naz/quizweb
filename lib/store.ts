import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { neon } from "@neondatabase/serverless";
import type { Question, QuestionInput } from "./types";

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

interface Store {
  getQuestions(): Promise<Question[]>;
  addQuestion(input: QuestionInput): Promise<Question>;
  updateQuestion(id: string, input: QuestionInput): Promise<Question | null>;
  deleteQuestion(id: string): Promise<boolean>;
}

// --- File store (local development) ---------------------------------------

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "questions.json");

async function readFileQuestions(): Promise<Question[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    return JSON.parse(raw) as Question[];
  } catch {
    await writeFileQuestions(SEED_QUESTIONS);
    return [...SEED_QUESTIONS];
  }
}

async function writeFileQuestions(questions: Question[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(questions, null, 2));
}

const fileStore: Store = {
  getQuestions: readFileQuestions,
  async addQuestion(input) {
    const questions = await readFileQuestions();
    const question: Question = { ...input, id: randomUUID() };
    questions.push(question);
    await writeFileQuestions(questions);
    return question;
  },
  async updateQuestion(id, input) {
    const questions = await readFileQuestions();
    const index = questions.findIndex((q) => q.id === id);
    if (index === -1) return null;
    questions[index] = { ...input, id };
    await writeFileQuestions(questions);
    return questions[index];
  },
  async deleteQuestion(id) {
    const questions = await readFileQuestions();
    const filtered = questions.filter((q) => q.id !== id);
    if (filtered.length === questions.length) return false;
    await writeFileQuestions(filtered);
    return true;
  },
};

// --- Postgres store (production, e.g. Neon on Vercel) ---------------------

function createPgStore(databaseUrl: string): Store {
  const sql = neon(databaseUrl);
  let ready: Promise<void> | null = null;

  function ensureReady(): Promise<void> {
    if (!ready) {
      ready = (async () => {
        await sql`
          CREATE TABLE IF NOT EXISTS questions (
            pos SERIAL,
            id TEXT PRIMARY KEY,
            data JSONB NOT NULL
          )
        `;
        const [{ count }] = await sql`
          SELECT COUNT(*)::int AS count FROM questions
        `;
        if (count === 0) {
          for (const q of SEED_QUESTIONS) {
            const { id, ...data } = q;
            await sql`
              INSERT INTO questions (id, data)
              VALUES (${id}, ${JSON.stringify(data)})
              ON CONFLICT (id) DO NOTHING
            `;
          }
        }
      })().catch((err) => {
        ready = null; // allow retry on next request
        throw err;
      });
    }
    return ready;
  }

  return {
    async getQuestions() {
      await ensureReady();
      const rows = await sql`
        SELECT id, data FROM questions ORDER BY pos
      `;
      return rows.map((row) => ({
        ...(row.data as QuestionInput),
        id: row.id as string,
      }));
    },
    async addQuestion(input) {
      await ensureReady();
      const id = randomUUID();
      await sql`
        INSERT INTO questions (id, data)
        VALUES (${id}, ${JSON.stringify(input)})
      `;
      return { ...input, id };
    },
    async updateQuestion(id, input) {
      await ensureReady();
      const rows = await sql`
        UPDATE questions SET data = ${JSON.stringify(input)}
        WHERE id = ${id}
        RETURNING id
      `;
      return rows.length > 0 ? { ...input, id } : null;
    },
    async deleteQuestion(id) {
      await ensureReady();
      const rows = await sql`
        DELETE FROM questions WHERE id = ${id} RETURNING id
      `;
      return rows.length > 0;
    },
  };
}

// --- Store selection -------------------------------------------------------

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const store: Store = databaseUrl ? createPgStore(databaseUrl) : fileStore;

export const getQuestions = store.getQuestions;
export const addQuestion = store.addQuestion;
export const updateQuestion = store.updateQuestion;
export const deleteQuestion = store.deleteQuestion;
