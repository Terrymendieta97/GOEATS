import { escapeHtml } from "../utils/validation";
import { sendUnifiedMail } from "../modules/notifications/mailConfig.service";
import { renderBaseLayout } from "../modules/notifications/email-templates";

interface SendInvoiceEmailParams {
  to: string;
  invoiceNumber: string;
  xmlContent: string;
  pdfBuffer: Buffer;
  businessName: string;
  customerName: string;
  isTest: boolean; // Test environment of the SRI: it has no tax value
}

export function renderInvoiceEmailHtml(params: Omit<SendInvoiceEmailParams, "to" | "xmlContent" | "pdfBuffer">): string {
  const contentHtml = `
    <p style="margin:0 0 14px 0;">
      Se ha generado y autorizado un comprobante electrónico a tu nombre emitido por <strong>${escapeHtml(params.businessName)}</strong>.
    </p>
    ${params.isTest ? `<p style="margin:0 0 14px 0;padding:10px 14px;border-radius:10px;background:#fef3c7;color:#92400e;font-weight:600;font-size:13px;">Comprobante emitido en ambiente de pruebas SRI (sin validez tributaria).</p>` : ""}
    <div class="card-box">
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13.5px;">
        <tr>
          <td style="padding:6px 0;color:#71717a;">Documento</td>
          <td style="padding:6px 0;text-align:right;font-weight:700;color:#18181b;">Factura Electrónica</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#71717a;border-top:1px solid #e7e5e4;">Establecimiento / Número</td>
          <td style="padding:6px 0;text-align:right;font-weight:700;color:#18181b;border-top:1px solid #e7e5e4;">${escapeHtml(params.invoiceNumber)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#71717a;border-top:1px solid #e7e5e4;">Emisor</td>
          <td style="padding:6px 0;text-align:right;font-weight:700;color:#18181b;border-top:1px solid #e7e5e4;">${escapeHtml(params.businessName)}</td>
        </tr>
      </table>
    </div>
    <p style="margin:0;">
      Adjunto encontrarás tus archivos oficiales: el <strong>PDF (RIDE)</strong> para visualización o impresión y el <strong>XML autorizado</strong> por el SRI.
    </p>
  `;

  return renderBaseLayout({
    preheader: `Factura electrónica ${params.invoiceNumber} de ${params.businessName}`,
    badge: "Comprobante SRI",
    title: `Tu factura electrónica ${params.invoiceNumber}`,
    recipientName: params.customerName,
    contentHtml,
    extraNote: "Conserva el archivo XML adjunto para tus registros contables.",
  });
}

/**
 * Envía un correo electrónico al cliente con la factura (PDF RIDE y XML Autorizado) adjuntos,
 * usando la configuración unificada de correo guardada en SuperAdmin (o .env).
 */
export async function sendInvoiceEmail(params: SendInvoiceEmailParams): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const html = renderInvoiceEmailHtml(params);
    const info = await sendUnifiedMail({
      to: params.to,
      fromNameOverride: `${params.businessName} vía GoEats`,
      subject: `${params.isTest ? "PRUEBA SIN VALIDEZ - " : ""}Factura Electrónica ${params.invoiceNumber} · ${params.businessName}`,
      html,
      attachments: [
        {
          filename: `Factura_${params.invoiceNumber}.pdf`,
          content: params.pdfBuffer,
          contentType: "application/pdf",
        },
        {
          filename: `Factura_${params.invoiceNumber}.xml`,
          content: params.xmlContent,
          contentType: "text/xml",
        },
      ],
    });
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error("Error al enviar correo de factura:", error);
    return { success: false, error: error.message || "Error al enviar correo" };
  }
}

export async function sendWelcomeEmail(params: { to: string; name: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const html = renderBaseLayout({
      badge: "Bienvenida",
      title: "Te damos la bienvenida a GoEats",
      recipientName: params.name,
      contentHtml: `<p>Tu cuenta ya está activa en <strong>GoEats</strong>. Explora los restaurantes disponibles cerca de ti y haz tu primer pedido en minutos.</p>`,
      actionButton: { text: "Explorar restaurantes", url: "https://goeats.ec/restaurants" },
    });
    const info = await sendUnifiedMail({
      to: params.to,
      subject: "Bienvenido a GoEats",
      html,
    });
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error("Error al enviar correo de bienvenida:", error);
    return { success: false, error: error.message || "Error al enviar correo" };
  }
}
