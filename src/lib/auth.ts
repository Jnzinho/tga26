import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const VOTER_COOKIE = "tga_voter";
const DEVICE_COOKIE = "tga_device";
const ONE_YEAR = 60 * 60 * 24 * 365;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireEnv(name: "VOTE_PASSWORD" | "ADMIN_TOKEN") {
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

function voterToken() {
  return createHmac("sha256", requireEnv("ADMIN_TOKEN"))
    .update(`voter:${requireEnv("VOTE_PASSWORD")}`)
    .digest("hex");
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: ONE_YEAR,
} as const;

export async function hasVoterAccess() {
  const store = await cookies();
  return safeEqual(store.get(VOTER_COOKIE)?.value, voterToken());
}

export async function requireVoterAccess() {
  if (!(await hasVoterAccess())) redirect("/entrar");
}

export async function grantVoterAccess(password: string) {
  if (!safeEqual(password.trim(), requireEnv("VOTE_PASSWORD"))) return false;
  const store = await cookies();
  store.set(VOTER_COOKIE, voterToken(), cookieOptions);
  return true;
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
  store.set(DEVICE_COOKIE, deviceId, cookieOptions);
  return deviceId;
}

export function isAdminToken(token: string) {
  return safeEqual(decodeURIComponent(token), requireEnv("ADMIN_TOKEN"));
}

export function requireAdmin(token: string) {
  if (!isAdminToken(token)) notFound();
}
