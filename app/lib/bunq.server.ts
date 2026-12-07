import { createHash, generateKeyPairSync, randomUUID, sign, verify } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

type Installation = {
  keyHash: string;
  privateKey: string;
  token: string;
  serverPublicKey: string;
  deviceId?: number;
};

type BunqItem = {
  Id?: { id: number };
  Token?: { token: string };
  ServerPublicKey?: { server_public_key: string };
  UserPerson?: { id: number };
  UserCompany?: { id: number };
  UserApiKey?: { id: number };
};

async function post(path: string, values: object, installation?: Installation) {
  const body = JSON.stringify(values);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
    "User-Agent": "GoGreen/1.0",
    "X-Bunq-Client-Request-Id": randomUUID(),
  };

  if (installation) {
    headers["X-Bunq-Client-Authentication"] = installation.token;
    headers["X-Bunq-Client-Signature"] = sign(
      "sha256", Buffer.from(body), installation.privateKey,
    ).toString("base64");
  }

  const response = await fetch(`https://api.bunq.com/v1${path}`, {
    method: "POST",
    headers,
    body,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();

  if (!response.ok) {
    throw new Error(`bunq ${path} failed (HTTP ${response.status}).`);
  }

  if (installation) {
    const signature = response.headers.get("X-Bunq-Server-Signature");
    if (!signature || !verify("sha256", Buffer.from(text), installation.serverPublicKey, Buffer.from(signature, "base64"))) {
      throw new Error("Could not verify the bunq response.");
    }
  }

  const result = JSON.parse(text) as { Response: BunqItem[] };
  return result.Response;
}

async function createInstallation(apiKey: string): Promise<Installation> {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  const result = await post("/installation", { client_public_key: publicKey });
  const token = result.find((item) => item.Token)?.Token?.token;
  const serverPublicKey = result.find((item) => item.ServerPublicKey)?.ServerPublicKey?.server_public_key;
  if (!token || !serverPublicKey) throw new Error("bunq did not return installation details.");

  const keyHash = createHash("sha256").update(apiKey).digest("hex");
  return { keyHash, privateKey, token, serverPublicKey };
}

async function registerDevice(apiKey: string, installation: Installation) {
  const result = await post("/device-server", { description: "GoGreen", secret: apiKey }, installation);
  const deviceId = result.find((item) => item.Id)?.Id?.id;
  if (!deviceId) throw new Error("bunq did not return a device ID.");
  installation.deviceId = deviceId;
}

async function openSession(apiKey: string, installation: Installation) {
  const result = await post("/session-server", { secret: apiKey }, installation);
  const token = result.find((item) => item.Token)?.Token?.token;
  const user = result.find((item) => item.UserApiKey || item.UserPerson || item.UserCompany);
  const userId = user?.UserApiKey?.id ?? user?.UserPerson?.id ?? user?.UserCompany?.id;
  if (!token || !userId) throw new Error("bunq did not return session details.");
  return { token, userId };
}

export async function createBunqUserConnection(accessToken: string) {
  const installation = await createInstallation(accessToken);
  await registerDevice(accessToken, installation);
  const { userId } = await openSession(accessToken, installation);
  return { accessToken, installation, userId };
}

export async function connectBunq() {
  const apiKey = process.env.BUNQ_API_KEY?.trim();
  if (!apiKey) throw new Error("Set BUNQ_API_KEY in .env.");
  if (apiKey.startsWith("sandbox_")) throw new Error("Use an API key from the regular bunq app.");

  const keyHash = createHash("sha256").update(apiKey).digest("hex");
  let installation: Installation | undefined;

  try {
    installation = JSON.parse(await readFile(".bunq.json", "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  if (installation && installation.keyHash !== keyHash) {
    throw new Error("The saved bunq connection belongs to a different API key.");
  }

  if (!installation) {
    installation = await createInstallation(apiKey);
    await writeFile(".bunq.json", JSON.stringify(installation), { mode: 0o600, flag: "wx" });
  }

  if (!installation.deviceId) {
    await registerDevice(apiKey, installation);
    await writeFile(".bunq.json", JSON.stringify(installation), { mode: 0o600 });
  }

  return openSession(apiKey, installation);
}
