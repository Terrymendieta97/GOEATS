import { Request, Response, NextFunction } from "express";
import { prisma } from "../../config/database";
import { env } from "../../config/env";
import { canEncryptSecrets, decryptSecret, encryptSecret } from "../../utils/secrets";
import { simulatedPaymentsAllowed } from "../../utils/validation";
import { renderInvoiceEmailHtml } from "../../services/email";
import { createPayphoneGateway, invalidatePlatformPayphoneCache } from "../payments/payphone";
import { EMAIL_TEMPLATE_CATALOG, renderEmailTemplate } from "./email-templates";
import { getResolvedMailConfig, invalidateMailConfigCache, sendUnifiedMail } from "./mailConfig.service";
import { NotificationService } from "./notification.service";
import { NotificationEvent } from "./notification.types";

/**
 * Obtener historial de correos enviados / fallidos (Sección 10 y 12 del Plan)
 */
export async function getEmailLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const skip = (page - 1) * limit;

    const { status, type, search } = req.query;

    const where: any = {};
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (type && type !== "ALL") {
      where.type = type;
    }
    if (search) {
      where.OR = [
        { recipientEmail: { contains: String(search), mode: "insensitive" } },
        { subject: { contains: String(search), mode: "insensitive" } },
        { eventId: { contains: String(search) } },
      ];
    }

    const [logs, total] = await Promise.all([
      prisma.emailNotification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.emailNotification.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Métricas generales y estado de configuración de Gmail OAuth2
 */
export async function getEmailStats(req: Request, res: Response, next: NextFunction) {
  try {
    const [total, sent, failed, pending] = await Promise.all([
      prisma.emailNotification.count(),
      prisma.emailNotification.count({ where: { status: "SENT" } }),
      prisma.emailNotification.count({ where: { status: "FAILED" } }),
      prisma.emailNotification.count({ where: { status: { in: ["PENDING", "SENDING"] } } }),
    ]);

    const isGmailOAuthReady = Boolean(
      (env.GMAIL_USER || process.env.GMAIL_USER) &&
      (env.GMAIL_CLIENT_ID || process.env.GMAIL_CLIENT_ID) &&
      (env.GMAIL_CLIENT_SECRET || process.env.GMAIL_CLIENT_SECRET) &&
      (env.GMAIL_REFRESH_TOKEN || process.env.GMAIL_REFRESH_TOKEN)
    );

    const smtpHost = process.env.SMTP_HOST || env.SMTP_HOST || "";
    const isGmailSmtp = Boolean(smtpHost.includes("gmail.com") && (process.env.SMTP_PASS || env.SMTP_PASS));

    return res.status(200).json({
      success: true,
      stats: {
        total,
        sent,
        failed,
        pending,
        gmailConfig: {
          isReady: isGmailOAuthReady || isGmailSmtp,
          isOAuthReady: isGmailOAuthReady,
          isGmailSmtp,
          smtpHost,
          user: env.GMAIL_USER || process.env.GMAIL_USER || null,
          hasClientId: Boolean(env.GMAIL_CLIENT_ID || process.env.GMAIL_CLIENT_ID),
          hasClientSecret: Boolean(env.GMAIL_CLIENT_SECRET || process.env.GMAIL_CLIENT_SECRET),
          hasRefreshToken: Boolean(env.GMAIL_REFRESH_TOKEN || process.env.GMAIL_REFRESH_TOKEN),
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Enviar un correo de prueba para verificar credenciales de Gmail OAuth2 en vivo
 */
export async function sendTestEmail(req: Request, res: Response, next: NextFunction) {
  try {
    const { to, role, templateKey } = req.body;
    const recipientEmail = to || req.user?.username || env.GMAIL_USER;

    if (!recipientEmail || !recipientEmail.includes("@")) {
      return res.status(400).json({
        success: false,
        message: "Proporciona un correo electrónico válido de destino para la prueba.",
      });
    }

    if (templateKey === "SRI_INVOICE") {
      const html = renderInvoiceEmailHtml({
        businessName: "Maku Sushi",
        customerName: "Cliente de Prueba GoEats",
        invoiceNumber: "001-001-000000125",
        isTest: true,
      });
      await sendUnifiedMail({
        to: recipientEmail,
        subject: "PRUEBA - Factura Electrónica 001-001-000000125 · Maku Sushi",
        html,
      });
      return res.status(200).json({
        success: true,
        message: `¡Correo de prueba (Factura SRI) enviado con éxito a ${recipientEmail}!`,
      });
    }

    const catalogEntry = templateKey ? EMAIL_TEMPLATE_CATALOG.find((t) => t.key === templateKey) : null;
    let event: NotificationEvent = (catalogEntry?.key as NotificationEvent) || NotificationEvent.CUSTOMER_WELCOME;
    let data: any = catalogEntry ? { ...catalogEntry.sampleData } : { name: "Usuario de Prueba GoEats" };

    if (!catalogEntry) {
      if (role === "DRIVER") {
        event = NotificationEvent.DRIVER_WELCOME;
      } else if (role === "RESTAURANT") {
        event = NotificationEvent.RESTAURANT_APPLICATION_RECEIVED;
        data = { restaurantName: "Maku Sushi" };
      }
    }

    const result = await NotificationService.dispatch({
      recipient: {
        email: recipientEmail,
        name: "Administrador Go Eats",
        userId: req.user?.userId,
      },
      event,
      eventId: `test_${Date.now()}`,
      data,
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: `Fallo al enviar correo de prueba: ${result.error}`,
      });
    }

    return res.status(200).json({
      success: true,
      message: `¡Correo de prueba enviado con éxito a ${recipientEmail}!`,
      notification: result.notification,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reintentar envío de un correo fallido
 */
export async function retryEmail(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ success: false, message: "ID inválido" });
    }

    const result = await NotificationService.retryRecord(id);
    return res.status(200).json({
      success: result.success,
      message: result.success ? "Correo reintentado exitosamente" : `Error al reintentar: ${result.error}`,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Reintentar todos los correos fallidos de una sola vez
 */
export async function retryAllFailed(req: Request, res: Response, next: NextFunction) {
  try {
    const failedList = await prisma.emailNotification.findMany({
      where: { status: "FAILED", type: { not: NotificationEvent.CUSTOMER_PASSWORD_RESET } },
      select: { id: true },
    });

    if (failedList.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No hay correos fallidos para reintentar.",
        succeeded: 0,
        failed: 0,
      });
    }

    let succeeded = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const item of failedList) {
      const result = await NotificationService.retryRecord(item.id);
      if (result.success) {
        succeeded++;
      } else {
        failed++;
        if (result.error) errors.push(String(result.error));
      }
    }

    return res.status(200).json({
      success: succeeded > 0,
      succeeded,
      failed,
      message: `Reintento completado: ${succeeded} enviados con éxito, ${failed} no pudieron enviarse.`,
      errors: errors.slice(0, 3),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Guardar y actualizar configuración de Gmail API o SMTP en backend/.env y en memoria
 */
export async function saveEmailConfig(req: Request, res: Response, next: NextFunction) {
  try {
    // Publicado, el archivo .env no existe o se pierde al reiniciar: el correo se configura en las variables del servicio
    if (process.env.NODE_ENV === "production") {
      return res.status(403).json({
        success: false,
        message: "En el sistema publicado, el correo se configura en las variables del servidor, no desde esta pantalla.",
      });
    }

    const {
      gmailUser,
      gmailClientId,
      gmailClientSecret,
      gmailRefreshToken,
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass,
    } = req.body;

    const fs = await import("fs");
    const path = await import("path");
    const envPath = path.resolve(process.cwd(), ".env");

    let envContent = "";
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, "utf8");
    }

    // Un salto de linea en un valor podria agregar otra variable al archivo .env
    const values = [gmailUser, gmailClientId, gmailClientSecret, gmailRefreshToken, smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass];
    if (values.some((v) => v !== undefined && (typeof v === "object" || /[\r\n]/.test(String(v)) || String(v).length > 500))) {
      return res.status(400).json({ success: false, message: "Algún dato tiene saltos de línea o es demasiado largo." });
    }

    const updateEnvVar = (key: string, val: string | number | boolean | undefined) => {
      if (val === undefined) return;
      const regex = new RegExp(`^${key}=.*$`, "m");
      const stringVal = `"${String(val).replace(/"/g, '\\"')}"`;
      if (regex.test(envContent)) {
        envContent = envContent.replace(regex, () => `${key}=${stringVal}`);
      } else {
        envContent += `\n${key}=${stringVal}`;
      }
      process.env[key] = String(val);
      (env as any)[key] = val;
    };

    if (gmailUser !== undefined) updateEnvVar("GMAIL_USER", gmailUser);
    if (gmailClientId !== undefined) updateEnvVar("GMAIL_CLIENT_ID", gmailClientId);
    if (gmailClientSecret !== undefined) updateEnvVar("GMAIL_CLIENT_SECRET", gmailClientSecret);
    if (gmailRefreshToken !== undefined) updateEnvVar("GMAIL_REFRESH_TOKEN", gmailRefreshToken);

    if (smtpHost !== undefined) updateEnvVar("SMTP_HOST", smtpHost);
    if (smtpPort !== undefined) updateEnvVar("SMTP_PORT", smtpPort);
    if (smtpSecure !== undefined) updateEnvVar("SMTP_SECURE", smtpSecure);
    if (smtpUser !== undefined) updateEnvVar("SMTP_USER", smtpUser);
    if (smtpPass !== undefined) updateEnvVar("SMTP_PASS", smtpPass);


    fs.writeFileSync(envPath, envContent.trim() + "\n", "utf8");

    const isGmailOAuthReady = Boolean(
      env.GMAIL_USER &&
      env.GMAIL_CLIENT_ID &&
      env.GMAIL_CLIENT_SECRET &&
      env.GMAIL_REFRESH_TOKEN
    );

    return res.status(200).json({
      success: true,
      message: "Configuración de correos guardada y activada correctamente.",
      isReady: isGmailOAuthReady,
    });
  } catch (error) {
    next(error);
  }
}

export async function getIntegrationsConfig(_req: Request, res: Response, next: NextFunction) {
  try {
    const [row, resolvedMail] = await Promise.all([
      prisma.platformSetting.upsert({
        where: { id: 1 },
        update: {},
        create: { id: 1 },
        select: {
          emailProvider: true,
          emailHost: true,
          emailPort: true,
          emailSecure: true,
          emailUser: true,
          emailFromName: true,
          emailFromAddress: true,
          emailSecret: true,
          payphoneEnabled: true,
          payphoneStoreId: true,
          payphoneToken: true,
        },
      }),
      getResolvedMailConfig(true),
    ]);

    return res.status(200).json({
      success: true,
      email: {
        provider: row.emailProvider || "SMTP",
        host: row.emailHost || "",
        port: row.emailPort || 465,
        secure: row.emailSecure !== false,
        user: row.emailUser || "",
        fromName: row.emailFromName || "GoEats",
        fromAddress: row.emailFromAddress || "",
        hasSecret: Boolean(row.emailSecret),
        isReady: resolvedMail.isReady,
        source: resolvedMail.source,
      },
      payphone: {
        enabled: row.payphoneEnabled === true,
        storeId: row.payphoneStoreId || "",
        hasToken: Boolean(row.payphoneToken),
        envConfigured: Boolean(process.env.PAYPHONE_TOKEN && process.env.PAYPHONE_STORE_ID),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function saveEmailPlatformConfig(req: Request, res: Response, next: NextFunction) {
  try {
    const { provider, host, port, secure, user, fromName, fromAddress, secret } = req.body ?? {};
    const cleanProvider = ["SMTP", "GMAIL", "RESEND"].includes(provider) ? provider : "SMTP";
    const cleanSecret = typeof secret === "string" ? secret.trim() : "";

    if (cleanSecret && !canEncryptSecrets()) {
      return res.status(400).json({
        success: false,
        message: "Falta configurar DATA_ENCRYPTION_KEY en el servidor para cifrar la clave de correo.",
      });
    }

    const parsedPort = Number(port);
    const cleanPort = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 465;

    await prisma.platformSetting.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        emailProvider: cleanProvider,
        emailHost: cleanProvider === "GMAIL" ? "smtp.gmail.com" : typeof host === "string" ? host.trim().slice(0, 160) || null : null,
        emailPort: cleanProvider === "GMAIL" ? 465 : cleanPort,
        emailSecure: cleanProvider === "GMAIL" ? true : secure !== false,
        emailUser: typeof user === "string" ? user.trim().slice(0, 160) || null : null,
        emailFromName: typeof fromName === "string" && fromName.trim() ? fromName.trim().slice(0, 80) : "GoEats",
        emailFromAddress: typeof fromAddress === "string" ? fromAddress.trim().slice(0, 160) || null : null,
        emailSecret: cleanSecret ? encryptSecret(cleanSecret) : null,
      },
      update: {
        emailProvider: cleanProvider,
        emailHost: cleanProvider === "GMAIL" ? "smtp.gmail.com" : typeof host === "string" ? host.trim().slice(0, 160) || null : undefined,
        emailPort: cleanProvider === "GMAIL" ? 465 : cleanPort,
        emailSecure: cleanProvider === "GMAIL" ? true : secure !== false,
        emailUser: typeof user === "string" ? user.trim().slice(0, 160) || null : undefined,
        emailFromName: typeof fromName === "string" && fromName.trim() ? fromName.trim().slice(0, 80) : "GoEats",
        emailFromAddress: typeof fromAddress === "string" ? fromAddress.trim().slice(0, 160) || null : undefined,
        emailSecret: cleanSecret ? encryptSecret(cleanSecret) : undefined,
      },
    });

    invalidateMailConfigCache();
    const resolved = await getResolvedMailConfig(true);
    return res.status(200).json({
      success: true,
      message: "Configuración del servicio de correos guardada y cifrada.",
      isReady: resolved.isReady,
    });
  } catch (error) {
    next(error);
  }
}

export async function savePayphonePlatformConfig(req: Request, res: Response, next: NextFunction) {
  try {
    const { enabled, storeId, token } = req.body ?? {};
    const cleanToken = typeof token === "string" ? token.trim() : "";
    const cleanStoreId = typeof storeId === "string" ? storeId.trim().slice(0, 80) || null : null;

    if (cleanToken && !canEncryptSecrets()) {
      return res.status(400).json({
        success: false,
        message: "Falta configurar DATA_ENCRYPTION_KEY en el servidor para cifrar el token de PayPhone.",
      });
    }

    await prisma.platformSetting.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        payphoneEnabled: enabled === true,
        payphoneStoreId: cleanStoreId,
        payphoneToken: cleanToken ? encryptSecret(cleanToken) : null,
      },
      update: {
        payphoneEnabled: typeof enabled === "boolean" ? enabled : undefined,
        payphoneStoreId: storeId !== undefined ? cleanStoreId : undefined,
        payphoneToken: cleanToken ? encryptSecret(cleanToken) : undefined,
      },
    });

    invalidatePlatformPayphoneCache();
    return res.status(200).json({
      success: true,
      message: "Configuración de PayPhone de GoEats guardada correctamente.",
    });
  } catch (error) {
    next(error);
  }
}

export async function testPlatformPayphone(req: Request, res: Response) {
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: 1 },
      select: { payphoneStoreId: true, payphoneToken: true },
    });
    const draftToken = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    const draftStoreId = typeof req.body?.storeId === "string" ? req.body.storeId.trim() : "";

    let token = draftToken;
    if (!token && row?.payphoneToken) {
      try {
        token = decryptSecret(row.payphoneToken).trim();
      } catch {
        return res.status(400).json({ success: false, message: "No se pudo leer el token guardado. Escríbelo nuevamente." });
      }
    }
    const storeId = draftStoreId || row?.payphoneStoreId?.trim() || "";
    if (!token || !storeId) {
      return res.status(400).json({ success: false, message: "Ingresa tanto el Store ID como el Token de PayPhone." });
    }

    if (token.toUpperCase() === "DEMO" && simulatedPaymentsAllowed() && process.env.NODE_ENV !== "production") {
      return res.status(200).json({
        success: true,
        demo: true,
        message: "Modo demostración activo. Las credenciales de prueba de PayPhone funcionan correctamente.",
      });
    }

    const gateway = createPayphoneGateway({ token, storeId, taxRate: Number(process.env.PAYPHONE_TAX_RATE ?? 15) });
    await gateway.prepare({
      clientTransactionId: `TEST-PLATFORM-${Date.now()}`,
      amountCents: 100,
      reference: "Prueba conexión GoEats",
      returnUrl: "https://goeats.ec/pago/payphone",
    });

    return res.status(200).json({
      success: true,
      demo: false,
      message: "Conexión exitosa con PayPhone Business. GoEats está listo para cobrar Plus y Planes con tarjeta.",
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "No se pudo conectar con PayPhone.";
    return res.status(400).json({ success: false, message: `PayPhone rechazó las credenciales: ${msg}` });
  }
}

export function listEmailTemplates(_req: Request, res: Response) {
  return res.status(200).json({
    success: true,
    templates: EMAIL_TEMPLATE_CATALOG.map(({ key, role, label, description }) => ({
      key,
      role,
      label,
      description,
    })),
  });
}

export function previewEmailTemplate(req: Request, res: Response) {
  const key = String(req.body?.templateKey || NotificationEvent.CUSTOMER_WELCOME);
  if (key === "SRI_INVOICE") {
    return res.status(200).json({
      success: true,
      subject: "Factura Electrónica 001-001-000000125 · Maku Sushi",
      html: renderInvoiceEmailHtml({
        businessName: "Maku Sushi",
        customerName: "Ana Pérez",
        invoiceNumber: "001-001-000000125",
        isTest: false,
      }),
    });
  }
  const entry = EMAIL_TEMPLATE_CATALOG.find((t) => t.key === key);
  if (!entry) {
    return res.status(404).json({ success: false, message: "Plantilla no encontrada." });
  }
  const recipientName =
    entry.role === "RESTAURANT" ? "Dueño de Maku Sushi" : entry.role === "DRIVER" ? "Carlos Méndez" : "Ana Pérez";
  const rendered = renderEmailTemplate(entry.key as NotificationEvent, entry.sampleData, recipientName);
  return res.status(200).json({
    success: true,
    subject: rendered.subject,
    html: rendered.html,
  });
}

