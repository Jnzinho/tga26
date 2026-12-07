import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const VOTER_COOKIE = "tga_voter";
const ADMIN_COOKIE = "tga_admin";
const DEVICE_COOKIE = "tga_device";
const ONE_YEAR = 60 * 60 * 24 * 365;
const ONE_WEEK = 60 * 60 * 24 * 7;
const WRONG_PASSWORD_DELAY_MS = 800;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireEnv(name: "VOTE_PASSWORD" | "ADMIN_PASSWORD") {
  const value = process.env[name];
  if (!value) throw new Error(`Defina a variável de ambiente ${name}.`);
  return value;
}

function safeEqual(a: string | undefined, b: string) {
  if (!a) return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function sessionToken(role: "voter" | "admin") {
  const password = requireEnv(role === "voter" ? "VOTE_PASSWORD" : "ADMIN_PASSWORD");
  return createHmac("sha256", requireEnv("ADMIN_PASSWORD")).update(`${role}:${password}`).digest("hex");
}

const baseCookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

async function hasSession(cookie: string, role: "voter" | "admin") {
  const store = await cookies();
  return safeEqual(store.get(cookie)?.value, sessionToken(role));
}

async function checkPassword(attempt: string, name: "VOTE_PASSWORD" | "ADMIN_PASSWORD") {
  if (safeEqual(attempt.trim(), requireEnv(name))) return true;
  await sleep(WRONG_PASSWORD_DELAY_MS);
  return false;
}

export async function hasVoterAccess() {
  return hasSession(VOTER_COOKIE, "voter");
}

export async function requireVoterAccess() {
  if (!(await hasVoterAccess())) redirect("/entrar");
}

export async function grantVoterAccess(password: string) {
  if (!(await checkPassword(password, "VOTE_PASSWORD"))) return false;
  const store = await cookies();
  store.set(VOTER_COOKIE, sessionToken("voter"), { ...baseCookie, sameSite: "lax", maxAge: ONE_YEAR });
  return true;
}

export async function hasAdminAccess() {
  return hasSession(ADMIN_COOKIE, "admin");
}

export async function requireAdminPage() {
  if (!(await hasAdminAccess())) redirect("/admin");
}

export async function assertAdmin() {
  if (!(await hasAdminAccess())) throw new Error("Acesso de admin necessário");
}

export async function grantAdminAccess(password: string) {
  if (!(await checkPassword(password, "ADMIN_PASSWORD"))) return false;
  const store = await cookies();
  store.set(ADMIN_COOKIE, sessionToken("admin"), { ...baseCookie, sameSite: "strict", maxAge: ONE_WEEK });
  return true;
}

export async function revokeAdminAccess() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function getDeviceId() {
  const store = await cookies();
  const value = store.get(DEVICE_COOKIE)?.value;
  return value && UUID_PATTERN.test(value) ? value : null;
}

export async function getOrCreateDeviceId() {
  const existing = await getDeviceId();
  if (existing) return existing;
  const deviceId = randomUUID();
  const store = await cookies();
  store.set(DEVICE_COOKIE, deviceId, { ...baseCookie, sameSite: "lax", maxAge: ONE_YEAR });
  return deviceId;
}
