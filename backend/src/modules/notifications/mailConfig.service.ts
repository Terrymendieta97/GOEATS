import nodemailer from "nodemailer";
import { prisma } from "../../config/database";
import { decryptSecret } from "../../utils/secrets";

export type MailProvider = "SMTP" | "GMAIL" | "RESEND";

export interface ResolvedMailConfig {
  source: "DB" | "ENV" | "NONE";
  provider: MailProvider;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromName: string;
  fromAddress: string;
  secret: string;
  isReady: boolean;
}

export interface SendMailInput {
  to: string;
  subject: string;
  html: string;
  fromNameOverride?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

let cachedConfig: { at: number; value: ResolvedMailConfig } | null = null;
const CACHE_TTL_MS = 15_000;

export function invalidateMailConfigCache() {
  cachedConfig = null;
}

function readEnvFallback(): ResolvedMailConfig {
  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  const fromName = (process.env.SMTP_FROM_NAME || "GoEats").trim();
  const fromAddr = (process.env.SMTP_FROM_ADDRESS || process.env.SMTP_USER || "").trim();
  if (resendKey && fromAddr) {
    return {
      source: "ENV",
      provider: "RESEND",
      host: "api.resend.com",
      port: 443,
      secure: true,
      user: fromAddr,
      fromName,
      fromAddress: fromAddr,
      secret: resendKey,
      isReady: true,
    };
  }
  const host = (process.env.SMTP_HOST || "").trim();
  const user = (process.env.SMTP_USER || "").trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const secure = process.env.SMTP_SECURE !== "false";
  const isReady = Boolean(host && !host.endsWith("example.com") && user && pass);
  return {
    source: isReady ? "ENV" : "NONE",
    provider: host.includes("gmail") ? "GMAIL" : "SMTP",
    host,
    port: Number.isFinite(port) ? port : 465,
    secure,
    user,
    fromName,
    fromAddress: fromAddr || user,
    secret: pass,
    isReady,
  };
}

export async function getResolvedMailConfig(forceRefresh = false): Promise<ResolvedMailConfig> {
  if (!forceRefresh && cachedConfig && Date.now() - cachedConfig.at < CACHE_TTL_MS) {
    return cachedConfig.value;
  }

  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: 1 },
      select: {
        emailProvider: true,
        emailHost: true,
        emailPort: true,
        emailSecure: true,
        emailUser: true,
        emailFromName: true,
        emailFromAddress: true,
        emailSecret: true,
      },
    });

    if (row && row.emailSecret) {
      let secret = "";
      try {
        secret = decryptSecret(row.emailSecret).trim();
      } catch {
        secret = "";
      }
      const provider = (["SMTP", "GMAIL", "RESEND"].includes(row.emailProvider) ? row.emailProvider : "SMTP") as MailProvider;
      const host = provider === "GMAIL" ? "smtp.gmail.com" : (row.emailHost || "").trim();
      const port = provider === "GMAIL" ? 465 : (row.emailPort || 465);
      const secure = provider === "GMAIL" ? true : row.emailSecure !== false;
      const user = (row.emailUser || "").trim();
      const fromName = (row.emailFromName || "GoEats").trim();
      const fromAddress = (row.emailFromAddress || user).trim();

      const isReady =
        provider === "RESEND"
          ? Boolean(secret && fromAddress)
          : Boolean(host && user && secret);

      if (isReady) {
        const value: ResolvedMailConfig = {
          source: "DB",
          provider,
          host,
          port,
          secure,
          user,
          fromName,
          fromAddress,
          secret,
          isReady: true,
        };
        cachedConfig = { at: Date.now(), value };
        return value;
      }
    }
  } catch {
    // Fallback to env if DB not ready
  }

  const fallback = readEnvFallback();
  cachedConfig = { at: Date.now(), value: fallback };
  return fallback;
}

/**
 * Unified sender used by BOTH NotificationService (transactional emails) and sendInvoiceEmail (SRI RIDE + XML).
 */
export async function sendUnifiedMail(input: SendMailInput): Promise<{ messageId: string; provider: string }> {
  const cfg = await getResolvedMailConfig();
  if (!cfg.isReady) {
    throw new Error("El servicio de correos no está configurado. Configura la clave en SuperAdmin → Correos.");
  }

  const senderName = (input.fromNameOverride || cfg.fromName || "GoEats").replace(/"/g, "");
  const fromHeader = `"${senderName}" <${cfg.fromAddress}>`;
  const textFallback = input.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

  if (cfg.provider === "RESEND") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: textFallback,
        attachments: input.attachments?.map((a) => ({
          filename: a.filename,
          content: Buffer.isBuffer(a.content) ? a.content.toString("base64") : Buffer.from(a.content).toString("base64"),
        })),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(`Resend rechazó el envío (${res.status}): ${String(json.message ?? json.name ?? "Error")}`);
    }
    return { messageId: String(json.id ?? `resend-${Date.now()}`), provider: "RESEND" };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.secret,
    },
  });

  const info = await transporter.sendMail({
    from: fromHeader,
    to: input.to,
    subject: input.subject,
    text: textFallback,
    html: input.html,
    attachments: input.attachments,
  });

  return { messageId: info.messageId || `smtp-${Date.now()}`, provider: cfg.provider };
}
