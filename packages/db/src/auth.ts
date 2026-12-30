// ERP sign-in. There is one admin and no sign-up: the username and password are ADMIN_USERNAME and
// ADMIN_PASSWORD in the repo's .env (here) or .env.production (server). Sessions are random tokens;
// only their SHA-256 is stored, so a copied database cannot be used to sign in.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getDb } from "./db.ts";

export const SESSION_DAYS = 30;

export interface Admin {
  username: string;
}

const sha256 = (text: string) => createHash("sha256").update(text).digest();

/** Compares in constant time (hashing first makes both sides the same length). */
function same(a: string, b: string) {
  return timingSafeEqual(sha256(a), sha256(b));
}

export function adminCredentials(): { username: string; password: string } | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  return username && password ? { username, password } : null;
}

/** Checks the username and password; on success returns a new session token for the cookie. */
export function signIn(username: string, password: string): string | null {
  const creds = adminCredentials();
  if (!creds) throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env");
  const ok = same(username.trim(), creds.username) && same(password, creds.password);
  if (!ok) return null;
  const token = randomBytes(32).toString("base64url");
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO sessions (token_hash, username, expires_at) VALUES (?, ?, ?)").run(
    sha256(token).toString("hex"),
    creds.username,
    Date.now() + SESSION_DAYS * 86_400_000,
  );
  return token;
}

/** The admin a session cookie belongs to. Sessions die when the username in .env changes. */
export function adminForSession(token: string | undefined): Admin | null {
  if (!token) return null;
  const creds = adminCredentials();
  if (!creds) return null;
  const row = getDb()
    .prepare("SELECT username FROM sessions WHERE token_hash = ? AND expires_at > ?")
    .get(sha256(token).toString("hex"), Date.now());
  if (!row || String(row.username) !== creds.username) return null;
  return { username: creds.username };
}

export function signOut(token: string | undefined) {
  if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token).toString("hex"));
}
