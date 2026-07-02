import { createHash } from "crypto";

export const ADMIN_COOKIE = "quiz_admin";

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin123";
}

export function getAdminToken(): string {
  return createHash("sha256")
    .update(`quizwiz:${getAdminPassword()}`)
    .digest("hex");
}

export function isAuthed(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(
    new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`)
  );
  return match?.[1] === getAdminToken();
}
