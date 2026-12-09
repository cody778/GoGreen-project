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
  CardDebit?: BunqCard;
  CardCredit?: BunqCard;
  Card?: BunqCard;
  MonetaryAccountBank?: BunqAccount;
  MonetaryAccountJoint?: BunqAccount;
  MonetaryAccountSavings?: BunqAccount;
  MonetaryAccountExternal?: BunqAccount;
  MonetaryAccountExternalSavings?: BunqAccount;
  MonetaryAccountCard?: BunqAccount;
  Payment?: {
    id: number;
    created: string;
    description?: string;
    counterparty_alias?: { display_name?: string };
    amount: { value: string; currency: string };
  };
};

type BunqAccount = { id: number; status: string; description?: string; currency?: string };

type BunqCard = {
  id: number;
  status: string;
  name_on_card?: string;
  preferred_name_on_card?: string;
  expiry_date?: string;
  primary_account_numbers?: { status?: string; four_digit?: string }[];
};

async function requestPage(path: string, values?: object, installation?: Installation, token = installation?.token) {
  const body = values === undefined ? undefined : JSON.stringify(values);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-cache",
    "User-Agent": "Resetly/1.0",
    "X-Bunq-Client-Request-Id": randomUUID(),
  };

  if (installation) {
    headers["X-Bunq-Client-Authentication"] = token ?? installation.token;
    headers["X-Bunq-Client-Signature"] = sign(
      "sha256", Buffer.from(body ?? ""), installation.privateKey,
    ).toString("base64");
  }

  const response = await fetch(`https://api.bunq.com/v1${path}`, {
    method: values === undefined ? "GET" : "POST",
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

  return JSON.parse(text) as { Response: BunqItem[]; Pagination?: { older_url?: string | null } };
}

async function request(path: string, values?: object, installation?: Installation, token = installation?.token) {
  return (await requestPage(path, values, installation, token)).Response;
}

async function createInstallation(apiKey: string): Promise<Installation> {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  const result = await request("/installation", { client_public_key: publicKey });
  const token = result.find((item) => item.Token)?.Token?.token;
  const serverPublicKey = result.find((item) => item.ServerPublicKey)?.ServerPublicKey?.server_public_key;
  if (!token || !serverPublicKey) throw new Error("bunq did not return installation details.");

  const keyHash = createHash("sha256").update(apiKey).digest("hex");
  return { keyHash, privateKey, token, serverPublicKey };
}

async function registerDevice(apiKey: string, installation: Installation) {
  const result = await request("/device-server", { description: "Resetly", secret: apiKey }, installation);
  const deviceId = result.find((item) => item.Id)?.Id?.id;
  if (!deviceId) throw new Error("bunq did not return a device ID.");
  installation.deviceId = deviceId;
}

async function openSession(apiKey: string, installation: Installation) {
  const result = await request("/session-server", { secret: apiKey }, installation);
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

export async function listBunqCards(connection: Awaited<ReturnType<typeof createBunqUserConnection>>) {
  const { installation, accessToken } = connection;
  const { token, userId } = await openSession(accessToken, installation);
  if (userId !== connection.userId) throw new Error("The bunq connection belongs to a different user.");

  const result = await request(`/user/${userId}/card?count=200`, undefined, installation, token);
  return result.flatMap((item) => {
    const card = item.CardDebit ?? item.CardCredit ?? item.Card;
    if (!card || !["ACTIVE", "DEACTIVATED", "PIN_TRIES_EXCEEDED"].includes(card.status)) return [];

    const numbers = card.primary_account_numbers ?? [];
    const number = numbers.find((number) => number.status === "ACTIVE" && /^\d{4}$/.test(number.four_digit ?? ""))
      ?? numbers.find((number) => !number.status && /^\d{4}$/.test(number.four_digit ?? ""));
    const expiry = card.expiry_date?.match(/^(\d{4})-(0[1-9]|1[0-2])-\d{2}$/);
    return [{
      id: card.id,
      holder: card.preferred_name_on_card?.trim() || card.name_on_card?.trim() || "Your bunq card",
      lastFour: number?.four_digit ?? "",
      expiry: expiry ? `${expiry[2]}/${expiry[1].slice(-2)}` : "",
      active: card.status === "ACTIVE",
    }];
  }).sort((a, b) => Number(b.active) - Number(a.active) || a.id - b.id);
}

async function loadAccounts(userId: number, installation: Installation, token: string) {
  const accounts: BunqAccount[] = [];
  let path: string | undefined = `/user/${userId}/monetary-account?count=200`;
  while (path) {
    const page = await requestPage(path, undefined, installation, token);
    for (const item of page.Response) {
      const account = item.MonetaryAccountBank ?? item.MonetaryAccountJoint ?? item.MonetaryAccountSavings
        ?? item.MonetaryAccountExternal ?? item.MonetaryAccountExternalSavings ?? item.MonetaryAccountCard;
      if (account?.status === "ACTIVE") accounts.push(account);
    }
    path = page.Pagination?.older_url?.replace(/^\/v1/, "");
  }
  return accounts;
}

export async function listBunqAccounts(connection: Awaited<ReturnType<typeof createBunqUserConnection>>) {
  const { installation, accessToken } = connection;
  const { token, userId } = await openSession(accessToken, installation);
  if (userId !== connection.userId) throw new Error("The bunq connection belongs to a different user.");

  const accounts = await loadAccounts(userId, installation, token);
  return accounts.map((account) => ({
    id: account.id,
    name: account.description?.trim() || "bunq account",
    currency: account.currency ?? "",
  }));
}

export async function listBunqTransactions(connection: Awaited<ReturnType<typeof createBunqUserConnection>>, limit = 3) {
  const count = Math.max(1, Math.min(50, Math.trunc(limit) || 3));
  const { installation, accessToken } = connection;
  const { token, userId } = await openSession(accessToken, installation);
  if (userId !== connection.userId) throw new Error("The bunq connection belongs to a different user.");

  const accounts = await loadAccounts(userId, installation, token);
  const transactions = [];
  for (const account of accounts) {
    const result = await request(`/user/${userId}/monetary-account/${account.id}/payment?count=${count}`, undefined, installation, token);
    for (const { Payment: payment } of result) {
      if (!payment) continue;
      transactions.push({
        id: `${account.id}:${payment.id}`,
        created: payment.created,
        description: payment.counterparty_alias?.display_name?.trim() || payment.description?.trim() || "Payment",
        amount: `${payment.amount.value.replace(/^-/, "−")} ${payment.amount.currency}`,
      });
    }
  }

  return transactions.sort((a, b) => b.created.localeCompare(a.created)).slice(0, count).map((transaction) => ({
    id: transaction.id,
    date: new Date(transaction.created.slice(0, 10)).toLocaleDateString("en-GB", {
      day: "numeric", month: "short", timeZone: "UTC",
    }),
    description: transaction.description,
    amount: transaction.amount,
  }));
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
