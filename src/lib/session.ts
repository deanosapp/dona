import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServiceSupabase } from "@/lib/supabase-server";

const COOKIE_NAME = "dona_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

type DonaSession = {
  userId: string;
  email: string;
  exp: number;
};

function sessionSecret() {
  const secret = process.env.DONA_SESSION_SECRET;
  if (!secret) throw new Error("DONA_SESSION_SECRET is not configured.");
  return secret;
}

function sign(payload: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function encodeSession(session: DonaSession) {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(value?: string): DonaSession | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature || sign(payload) !== signature) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as DonaSession;
    return session.exp > Date.now() ? session : null;
  } catch {
    return null;
  }
}

export async function createDonaSession(userId: string, email: string) {
  const cookieStore = await cookies();
  const value = encodeSession({
    userId,
    email,
    exp: Date.now() + MAX_AGE_SECONDS * 1000,
  });

  cookieStore.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearDonaSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getDonaSession() {
  const cookieStore = await cookies();
  return decodeSession(cookieStore.get(COOKIE_NAME)?.value);
}

export async function getCurrentDonaUser() {
  const session = await getDonaSession();
  if (!session) return null;
  return { id: session.userId, email: session.email };
}

export async function findSupabaseUserByEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const supabase = createServiceSupabase();
  let page = 1;

  while (page <= 20) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 100,
    });

    if (error) throw error;

    const user = data.users.find((candidate) => candidate.email?.toLowerCase() === normalizedEmail);
    if (user?.email) return { id: user.id, email: user.email };
    if (data.users.length < 100) break;
    page += 1;
  }

  return null;
}
