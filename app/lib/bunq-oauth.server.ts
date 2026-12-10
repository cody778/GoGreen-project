import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createCookie } from "react-router";
import type { createBunqUserConnection } from "./bunq.server";
import { bunqReturnTo } from "./bunq-return";

type BunqConnection = Awaited<ReturnType<typeof createBunqUserConnection>>;
const directory = ".bunq-oauth";

export function getBunqOAuthConfig() {
  const clientId = process.env.BUNQ_CLIENT_ID;
  const clientSecret = process.env.BUNQ_CLIENT_SECRET;
  const redirectUri = process.env.BUNQ_REDIRECT_URI;
  const sessionSecret = process.env.SESSION_SECRET;
  const encryptionKey = process.env.BUNQ_ENCRYPTION_KEY;
  if (!clientId || !clientSecret || !redirectUri || !sessionSecret || !encryptionKey) {
    throw new Error("The bunq connection is not configured.");
  }
  if (sessionSecret.length < 32 || !/^[a-f0-9]{64}$/i.test(encryptionKey)) {
    throw new Error("The bunq server secrets are invalid.");
  }
  return { clientId, clientSecret, redirectUri, sessionSecret, encryptionKey };
}

export function bunqStateCookie() {
  const config = getBunqOAuthConfig();
  return createCookie("bunq_oauth", {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(config.redirectUri).protocol === "https:",
    path: "/bunq",
    maxAge: 600,
    secrets: [config.sessionSecret],
  });
}

export async function beginBunqAuthorization(userId: string, returnTo = "/onboarding/card") {
  const config = getBunqOAuthConfig();
  const state = randomBytes(32).toString("hex");
  const pendingDirectory = join(directory, "pending");
  await mkdir(pendingDirectory, { recursive: true, mode: 0o700 });
  await writeFile(join(pendingDirectory, state), JSON.stringify({
    userId, returnTo: bunqReturnTo(returnTo), expiresAt: Date.now() + 600000,
  }), { flag: "wx", mode: 0o600 });

  const url = new URL("https://oauth.bunq.com/auth");
  url.search = new URLSearchParams({
    response_type: "code", client_id: config.clientId,
    redirect_uri: config.redirectUri, state,
  }).toString();
  return { url: url.toString(), cookie: await bunqStateCookie().serialize(state) };
}

export async function consumeBunqState(request: Request, userId: string) {
  const params = new URL(request.url).searchParams;
  const state = params.get("state");
  if (!state || !/^[a-f0-9]{64}$/.test(state) || params.getAll("state").length !== 1) return false;
  const cookieState = await bunqStateCookie().parse(request.headers.get("Cookie"));
  if (state !== cookieState) return false;

  const path = join(directory, "pending", state);
  try {
    const pending = JSON.parse(await readFile(path, "utf8"));
    if (pending.userId !== userId) return false;
    await unlink(path);
    if (typeof pending.expiresAt !== "number" || pending.expiresAt <= Date.now()) return false;
    return bunqReturnTo(pending.returnTo);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

export async function exchangeBunqCode(code: string) {
  const config = getBunqOAuthConfig();
  const url = new URL("https://api.oauth.bunq.com/v1/token");
  url.search = new URLSearchParams({
    grant_type: "authorization_code", code, redirect_uri: config.redirectUri,
    client_id: config.clientId, client_secret: config.clientSecret,
  }).toString();
  try {
    const response = await fetch(url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
      headers: { "Accept": "application/json", "Cache-Control": "no-store" },
    });
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (typeof result.access_token !== "string" || !result.access_token.trim()) throw new Error();
    return result.access_token as string;
  } catch {
    throw new Error("Could not exchange the bunq authorization code.");
  }
}

function connectionPath(userId: string) {
  const name = createHash("sha256").update(userId).digest("hex");
  return join(directory, "connections", `${name}.json`);
}

export async function removeBunqConnection(userId: string) {
  await unlink(connectionPath(userId)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export async function saveBunqConnection(userId: string, connection: BunqConnection) {
  const key = Buffer.from(getBunqOAuthConfig().encryptionKey, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(userId));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(connection), "utf8"), cipher.final()]);
  const content = JSON.stringify({
    iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"),
    data: encrypted.toString("base64"),
  });
  await mkdir(join(directory, "connections"), { recursive: true, mode: 0o700 });
  const path = connectionPath(userId);
  const temporary = `${path}.${randomBytes(8).toString("hex")}.tmp`;
  await writeFile(temporary, content, { flag: "wx", mode: 0o600 });
  try {
    await rename(temporary, path);
  } finally {
    await unlink(temporary).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

export async function readBunqConnection(userId: string): Promise<BunqConnection | null> {
  let content: string;
  try {
    content = await readFile(connectionPath(userId), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const saved = JSON.parse(content);
  const key = Buffer.from(getBunqOAuthConfig().encryptionKey, "hex");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(saved.iv, "base64"));
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(Buffer.from(saved.tag, "base64"));
  const plaintext = Buffer.concat([decipher.update(Buffer.from(saved.data, "base64")), decipher.final()]);
  return JSON.parse(plaintext.toString("utf8"));
}
