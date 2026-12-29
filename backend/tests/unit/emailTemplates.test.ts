import assert from "node:assert/strict";
import test from "node:test";
import { EMAIL_TEMPLATE_CATALOG, renderEmailTemplate } from "../../src/modules/notifications/email-templates";
import { NotificationEvent } from "../../src/modules/notifications/notification.types";
import { renderInvoiceEmailHtml } from "../../src/services/email";

test("todas las plantillas del catálogo renderizan HTML limpio con línea gráfica GoEats", () => {
  assert.ok(EMAIL_TEMPLATE_CATALOG.length >= 18, "debe cubrir Clientes, Restaurantes y Motorizados");

  for (const entry of EMAIL_TEMPLATE_CATALOG) {
    if (entry.key === "SRI_INVOICE") {
      const html = renderInvoiceEmailHtml({
        businessName: "Maku Sushi",
        customerName: "Ana <script>alert(1)</script>",
        invoiceNumber: "001-001-000000125",
        isTest: false,
      });
      assert.match(html, /Go<span>Eats<\/span>/);
      assert.match(html, /#ffffff/i);
      assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
      continue;
    }

    const rendered = renderEmailTemplate(entry.key as NotificationEvent, entry.sampleData, "Usuario <Test>");
    assert.ok(rendered.subject.length > 3, `asunto vacío en ${entry.key}`);
    assert.match(rendered.html, /Go<span>Eats<\/span>/, `falta marca GoEats en ${entry.key}`);
    assert.match(rendered.html, /#ffffff/i, `fondo blanco en ${entry.key}`);
    assert.doesNotMatch(rendered.html, /Usuario <Test>/, `debe escapar HTML en ${entry.key}`);
  }
});

test("botones CTA de correos usan el rojo oficial de GoEats (#d92d20) y sin header oscuro", () => {
  const rendered = renderEmailTemplate(NotificationEvent.CUSTOMER_PLUS_APPROVED, {
    planName: "Plus mensual",
    amount: 4.99,
  }, "Ana");
  assert.match(rendered.html, /#d92d20/i);
  assert.doesNotMatch(rendered.html, /#0f172a/i);
});
