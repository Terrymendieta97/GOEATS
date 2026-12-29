import assert from "node:assert/strict";
import net from "node:net";
import { after, before, test } from "node:test";

// The mail account saved in SuperAdmin → Correos has to work for every mail, not only for the test one.
// The mailbox is a fake one on this computer: nothing goes out
process.env.DATA_ENCRYPTION_KEY = "clave-solo-de-esta-prueba-0123456789";
for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "RESEND_API_KEY", "GMAIL_USER", "GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN"]) process.env[key] = "";

const received: string[] = [];
const mailbox = net.createServer((socket) => {
  let text = "";
  let inBody = false;
  socket.write("220 prueba\r\n");
  socket.on("data", (chunk) => {
    text += chunk;
    for (let end = text.indexOf(inBody ? "\r\n.\r\n" : "\r\n"); end >= 0; end = text.indexOf(inBody ? "\r\n.\r\n" : "\r\n")) {
      const line = text.slice(0, end);
      text = text.slice(end + (inBody ? 5 : 2));
      if (inBody) { inBody = false; socket.write("250 ok\r\n"); continue; }
      if (line.startsWith("RCPT")) received.push(line);
      if (line === "DATA") { inBody = true; socket.write("354 sigue\r\n"); }
      else if (line.startsWith("EHLO")) socket.write("250-prueba\r\n250 AUTH PLAIN\r\n");
      else if (line.startsWith("AUTH")) socket.write("235 ok\r\n");
      else if (line === "QUIT") socket.end("221 adios\r\n");
      else socket.write("250 ok\r\n");
    }
  });
});

let service: typeof import("../../src/modules/notifications/notification.service").NotificationService;
let forgetConfig: () => void;
let saved: Record<string, unknown> | null = null;

before(async () => {
  await new Promise<void>((done) => mailbox.listen(0, "127.0.0.1", done));
  const { prisma } = await import("../../src/config/database");
  const { encryptSecret } = await import("../../src/utils/secrets");
  service = (await import("../../src/modules/notifications/notification.service")).NotificationService;
  forgetConfig = (await import("../../src/modules/notifications/mailConfig.service")).invalidateMailConfigCache;
  const account = {
    emailProvider: "SMTP", emailHost: "127.0.0.1", emailPort: (mailbox.address() as net.AddressInfo).port, emailSecure: false,
    emailUser: "envios@example.test", emailFromName: "GoEats", emailFromAddress: "envios@example.test", emailSecret: encryptSecret("clave-de-prueba"),
  };
  const record = { id: 1, eventId: null, recipientEmail: "ana@example.test", type: "CUSTOMER_WELCOME", status: "FAILED" };
  Object.assign(prisma.platformSetting, { findUnique: async () => saved && account });
  Object.assign(prisma.emailNotification, { findUnique: async () => record, update: async ({ data }: { data: object }) => ({ ...record, ...data }) });
  saved = account;
});
after(() => { mailbox.close(); });

test("con el correo guardado en SuperAdmin se puede recuperar la clave y avisar de la suscripción", async () => {
  forgetConfig();
  assert.equal(await service.isEmailReady(), true);
});

test("los avisos directos salen por la cuenta guardada en SuperAdmin", async () => {
  forgetConfig();
  received.length = 0;
  await service.sendDirectMail({ to: "soporte@example.test", subject: "Ticket", html: "<p>Hola</p>" });
  assert.deepEqual(received, ["RCPT TO:<soporte@example.test>"]);
});

test("reintentar un correo usa la cuenta guardada en SuperAdmin", async () => {
  forgetConfig();
  received.length = 0;
  const result = await service.retryRecord(1);
  assert.equal(result.success, true);
  assert.deepEqual(received, ["RCPT TO:<ana@example.test>"]);
});

test("sin ninguna cuenta dice que no puede enviar", async () => {
  saved = null;
  forgetConfig();
  assert.equal(await service.isEmailReady(), false);
  await assert.rejects(service.sendDirectMail({ to: "ana@example.test", subject: "Hola", html: "<p>Hola</p>" }), /no está configurado/);
});
