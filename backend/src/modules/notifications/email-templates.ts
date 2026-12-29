import { NotificationEvent } from "./notification.types";
import { escapeHtml } from "../../utils/validation";
import { getWebBase } from "../auth/passwordReset";

const appBaseUrl = () => (getWebBase(process.env) || "https://goeats.ec").replace(/\/+$/, "");

interface BaseLayoutOptions {
  preheader?: string;
  badge?: string;
  badgeColor?: string;
  title: string;
  recipientName: string;
  contentHtml: string;
  actionButton?: {
    text: string;
    url: string;
    bgColor?: string;
  };
  extraNote?: string;
}

export function renderBaseLayout(opts: BaseLayoutOptions): string {
  // GoEats official brand palette: pure white surface, crisp ink (#18181b), GoEats red (#d92d20) exclusively for primary CTA
  const buttonBg = "#d92d20";
  const baseUrl = appBaseUrl();
  const safeTitle = escapeHtml(opts.title);
  const safePreheader = escapeHtml(opts.preheader || opts.title);

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #fafaf9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      color: #18181b;
    }
    .wrapper {
      box-sizing: border-box;
      width: 100%;
      background-color: #fafaf9;
      padding: 36px 14px;
    }
    .container {
      max-width: 580px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid #e7e5e4;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.04);
    }
    .header {
      background-color: #ffffff;
      padding: 26px 28px 20px;
      text-align: left;
      border-bottom: 1px solid #f4f4f5;
    }
    .logo {
      font-size: 26px;
      font-weight: 900;
      letter-spacing: -0.6px;
      color: #18181b;
      text-decoration: none;
      display: inline-block;
    }
    .logo span {
      color: #d92d20;
    }
    .header-badge {
      display: inline-block;
      margin-left: 10px;
      padding: 3px 10px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      background-color: #f4f4f5;
      color: #52525b;
      vertical-align: middle;
    }
    .body {
      padding: 30px 28px;
    }
    .title {
      font-size: 21px;
      font-weight: 800;
      color: #18181b;
      margin: 0 0 14px 0;
      line-height: 1.3;
    }
    .greeting {
      font-size: 15px;
      color: #27272a;
      margin-bottom: 16px;
    }
    .content {
      font-size: 14.5px;
      line-height: 1.65;
      color: #3f3f46;
    }
    .card-box {
      background-color: #fafaf9;
      border: 1px solid #e7e5e4;
      border-radius: 12px;
      padding: 18px 20px;
      margin: 22px 0;
    }
    .btn-container {
      text-align: center;
      margin: 28px 0 16px;
    }
    .btn {
      display: inline-block;
      background-color: ${buttonBg};
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 700;
      font-size: 14.5px;
      padding: 13px 28px;
      border-radius: 10px;
    }
    .footer {
      background-color: #fafaf9;
      border-top: 1px solid #e7e5e4;
      padding: 22px 24px;
      text-align: center;
      font-size: 12px;
      color: #71717a;
    }
    .footer-links {
      margin-top: 10px;
    }
    .footer-links a {
      color: #52525b;
      text-decoration: none;
      margin: 0 8px;
      font-weight: 600;
    }
    .footer-links a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</div>
  <div class="wrapper">
    <div class="container">
      <!-- HEADER -->
      <div class="header">
        <a href="${baseUrl}" class="logo">Go<span>Eats</span></a>
        ${opts.badge ? `<span class="header-badge">${escapeHtml(opts.badge)}</span>` : ""}
      </div>

      <!-- BODY -->
      <div class="body">
        <h1 class="title">${safeTitle}</h1>
        <div class="greeting">Hola, <strong>${escapeHtml(opts.recipientName)}</strong>:</div>

        <div class="content">
          ${opts.contentHtml}
        </div>

        ${
          opts.actionButton
            ? `
          <div class="btn-container">
            <a href="${opts.actionButton.url}" class="btn" style="background-color: ${buttonBg};">${escapeHtml(opts.actionButton.text)}</a>
          </div>
        `
            : ""
        }

        ${
          opts.extraNote
            ? `
          <p style="font-size: 12.5px; color: #71717a; text-align: center; margin-top: 22px;">
            ${opts.extraNote}
          </p>
        `
            : ""
        }
      </div>

      <!-- FOOTER -->
      <div class="footer">
        <div style="font-weight: 700; color: #27272a; margin-bottom: 4px;">GoEats — Tu comida favorita, directo a tu puerta</div>
        <div>© ${new Date().getFullYear()} GoEats. Todos los derechos reservados.</div>
        <div class="footer-links">
          <a href="${baseUrl}">Ir a GoEats</a>
          <a href="${baseUrl}/support">Soporte</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `.trim();
}

/**
 * Renderizador de plantillas por rol y evento
 */
export function renderEmailTemplate(
  event: NotificationEvent,
  data: Record<string, any>,
  recipientName: string
): { subject: string; templatePath: string; html: string } {
  switch (event) {
    // ==========================================
    // CLIENTES
    // ==========================================
    case NotificationEvent.CUSTOMER_WELCOME: {
      const subject = ` ¡Bienvenido a Go Eats, ${recipientName}! Tu cuenta está lista`;
      const html = renderBaseLayout({
        title: "¡Bienvenido a la comunidad Go Eats!",
        recipientName,
        badge: "CLIENTE GO EATS",
        contentHtml: `
          <p>Nos alegra mucho tenerte con nosotros. A partir de ahora podrás explorar los mejores restaurantes de tu ciudad, pedir a domicilio en tiempo real y disfrutar de promociones exclusivas.</p>
          
          <div class="card-box" style="text-align: center; background-color: #fff1f2; border-color: #fecdd3;">
            <div style="font-size: 12px; font-weight: 700; color: #e11d48; text-transform: uppercase;">CUPÓN DE PRIMERA COMPRA (15% OFF)</div>
            <div style="font-size: 24px; font-weight: 900; color: #9f1239; margin: 6px 0; letter-spacing: 1px;">BIENVENIDO15</div>
            <div style="font-size: 12px; color: #881337;">Aplica este cupón en el checkout para obtener 15% de descuento en tu primer pedido.</div>
          </div>

          <p>¿Qué te provoca hoy? Hamburguesas, sushi, pizzas artesanales o comida típica: todo al alcance de un clic.</p>
        `,
        actionButton: {
          text: "Explorar Restaurantes",
          url: data.appUrl || "http://localhost:5173",
        },
        extraNote: "Si no creaste esta cuenta, ignora este correo con total tranquilidad.",
      });
      return { subject, templatePath: "customer/welcome", html };
    }

    case NotificationEvent.CUSTOMER_VERIFY_EMAIL: {
      const subject = `Verifica tu correo electrónico — Go Eats`;
      const html = renderBaseLayout({
        title: "Confirma tu dirección de correo",
        recipientName,
        badge: "SEGURIDAD",
        badgeColor: "#3b82f6",
        contentHtml: `
          <p>Para proteger la seguridad de tu cuenta y asegurar que recibas las notificaciones de tus pedidos, necesitamos verificar tu correo electrónico.</p>
          <div class="card-box" style="text-align: center;">
            <p style="margin: 0; font-size: 14px; color: #64748b;">Tu código de seguridad temporal es:</p>
            <div style="font-size: 28px; font-weight: 900; color: #0f172a; margin: 10px 0; letter-spacing: 4px;">${data.verificationCode || "784912"}</div>
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">Válido por los próximos 15 minutos.</p>
          </div>
        `,
        actionButton: {
          text: "Verificar mi Cuenta",
          url: data.verifyUrl || "http://localhost:5173",
          bgColor: "#3b82f6",
        },
      });
      return { subject, templatePath: "customer/verify-email", html };
    }

    case NotificationEvent.CUSTOMER_PASSWORD_RESET: {
      const subject = `Recuperación de contraseña — Go Eats`;
      const html = renderBaseLayout({
        title: "Restablece tu contraseña",
        recipientName,
        badge: "SEGURIDAD",
        contentHtml: `
          <p>Alguien pidió cambiar la contraseña de tu cuenta de Go Eats.</p>
          <p>Tu usuario es <strong>${escapeHtml(data.username)}</strong>. Toca el botón para elegir una contraseña nueva.</p>
          <p>El enlace sirve una sola vez y vence en ${Number(data.minutes)} minutos. Si el botón no abre, copia esta dirección en tu navegador:</p>
          <p style="word-break: break-all; font-size: 12px;">${escapeHtml(data.resetUrl)}</p>
        `,
        actionButton: {
          text: "Elegir contraseña nueva",
          url: data.resetUrl,
        },
        extraNote: "Si no fuiste tú, ignora este mensaje: tu contraseña sigue igual. No compartas este enlace con nadie.",
      });
      return { subject, templatePath: "customer/password-reset", html };
    }

    case NotificationEvent.ORDER_CREATED: {
      const subject = `Pedido recibido #${data.orderNumber || data.orderId} — Go Eats`;
      const html = renderBaseLayout({
        title: `¡Hemos recibido tu pedido #${data.orderNumber || data.orderId}!`,
        recipientName,
        badge: "PEDIDO RECIBIDO",
        badgeColor: "#3b82f6",
        contentHtml: `
          <p>Tu orden ha sido enviada exitosamente al restaurante <strong>${data.restaurantName || "Restaurante"}</strong> y está a la espera de confirmación.</p>
          
          <div class="card-box">
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 10px;">
              <span style="font-weight: 700; color: #1e293b;">Resumen del Pedido</span>
              <span style="font-weight: 700; color: #ff4757;">Total: $${Number(data.orderTotal || 0).toFixed(2)}</span>
            </div>
            ${Number(data.shippingToDriver || 0) > 0 ? `<p style="margin: 4px 0; font-size: 13px;">Pagado al local: $${(Number(data.orderTotal || 0) - Number(data.shippingToDriver)).toFixed(2)}. Paga $${Number(data.shippingToDriver).toFixed(2)} de envío en efectivo al motorizado.</p>` : ""}
            <p style="margin: 4px 0; font-size: 13px;"><strong>Restaurante:</strong> ${data.restaurantName || "Restaurante"}</p>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Dirección de entrega:</strong> ${data.deliveryAddress || "A convenir"}</p>
            ${data.itemsList ? `<div style="margin-top: 8px; font-size: 13px; color: #64748b;">${data.itemsList}</div>` : ""}
          </div>

          <p>Te notificaremos en cuanto el restaurante empiece a preparar tus alimentos.</p>
        `,
        actionButton: {
          text: "Ver Estado del Pedido",
          url: data.trackingUrl || `http://localhost:5173/profile`,
        },
      });
      return { subject, templatePath: "customer/order-created", html };
    }

    case NotificationEvent.ORDER_ACCEPTED: {
      const subject = `¡Tu pedido #${data.orderNumber || data.orderId} fue aceptado! — Go Eats`;
      const html = renderBaseLayout({
        title: `¡El restaurante aceptó tu pedido!`,
        recipientName,
        badge: "PEDIDO ACEPTADO",
        badgeColor: "#10b981",
        contentHtml: `
          <p>El restaurante <strong>${data.restaurantName || "Restaurante"}</strong> ha aceptado tu pedido <strong>#${data.orderNumber || data.orderId}</strong> y pronto iniciará su preparación.</p>
          
          ${data.estimatedTime ? `<div class="card-box" style="background-color: #ecfdf5; border-color: #a7f3d0;">
            <p style="margin: 0; font-size: 14px; color: #065f46; font-weight: 600;">
               Tiempo estimado de entrega: ${data.estimatedTime}
            </p>
          </div>` : ""}
        `,
        actionButton: {
          text: "Rastrear Pedido en Vivo",
          url: data.trackingUrl || "http://localhost:5173/profile",
          bgColor: "#10b981",
        },
      });
      return { subject, templatePath: "customer/order-accepted", html };
    }

    case NotificationEvent.ORDER_PREPARING: {
      const subject = ` Tu pedido #${data.orderNumber || data.orderId} se está preparando — Go Eats`;
      const html = renderBaseLayout({
        title: `La cocina está en marcha`,
        recipientName,
        badge: "EN PREPARACIÓN",
        badgeColor: "#f59e0b",
        contentHtml: `
          <p>El chef de <strong>${data.restaurantName || "Restaurante"}</strong> ya está cocinando los platillos de tu pedido <strong>#${data.orderNumber || data.orderId}</strong>.</p>
          <p>Todo se prepara al momento con ingredientes frescos para que lo disfrutes al máximo.</p>
        `,
        actionButton: {
          text: "Seguir en el Mapa",
          url: data.trackingUrl || "http://localhost:5173/profile",
        },
      });
      return { subject, templatePath: "customer/order-preparing", html };
    }

    case NotificationEvent.DRIVER_ASSIGNED: {
      const subject = ` Repartidor asignado a tu pedido #${data.orderNumber || data.orderId} — Go Eats`;
      const html = renderBaseLayout({
        title: `Tu repartidor va en camino al local`,
        recipientName,
        badge: "REPARTIDOR ASIGNADO",
        badgeColor: "#6366f1",
        contentHtml: `
          <p>El motorizado <strong>${data.driverName || "Repartidor Go Eats"}</strong> ha sido asignado para recoger tu orden <strong>#${data.orderNumber || data.orderId}</strong> en <strong>${data.restaurantName}</strong>.</p>
          
          <div class="card-box" style="background-color: #eef2ff; border-color: #c7d2fe;">
            <div style="font-size: 13px; font-weight: 700; color: #3730a3;">PIN DE SEGURIDAD PARA ENTREGA:</div>
            <div style="font-size: 26px; font-weight: 900; color: #4338ca; margin: 6px 0; letter-spacing: 3px;">
              ${data.deliveryPin || "••••"}
            </div>
            <div style="font-size: 12px; color: #4f46e5;">Proporciona este código a tu repartidor al momento de recibir tu comida.</div>
          </div>
        `,
        actionButton: {
          text: "Rastrear Repartidor",
          url: data.trackingUrl || "http://localhost:5173/profile",
          bgColor: "#6366f1",
        },
      });
      return { subject, templatePath: "customer/driver-assigned", html };
    }

    case NotificationEvent.ORDER_ON_THE_WAY: {
      const subject = ` Tu pedido #${data.orderNumber || data.orderId} va en camino — Go Eats`;
      const html = renderBaseLayout({
        title: `¡Tu comida está muy cerca!`,
        recipientName,
        badge: "EN CAMINO",
        badgeColor: "#ff4757",
        contentHtml: `
          <p><strong>${data.driverName || "Tu repartidor"}</strong> ya recogió tu pedido en <strong>${data.restaurantName}</strong> y se dirige a tu dirección de entrega:</p>
          <div class="card-box">
            <p style="margin: 0; font-size: 13px; color: #1e293b;"> <strong>Destino:</strong> ${data.deliveryAddress || "Tu ubicación"}</p>
            ${data.deliveryPin ? `<p style="margin: 6px 0 0 0; font-size: 13px; color: #ff4757;"> <strong>PIN de entrega:</strong> ${data.deliveryPin}</p>` : ""}
          </div>
        `,
        actionButton: {
          text: "Ver Ubicación en Vivo",
          url: data.trackingUrl || "http://localhost:5173/profile",
        },
      });
      return { subject, templatePath: "customer/order-on-the-way", html };
    }

    case NotificationEvent.ORDER_DELIVERED: {
      const subject = ` ¡Pedido #${data.orderNumber || data.orderId} entregado! Buen provecho — Go Eats`;
      const html = renderBaseLayout({
        title: `¡Esperamos que disfrutes tu comida!`,
        recipientName,
        badge: "ENTREGADO",
        badgeColor: "#10b981",
        contentHtml: `
          <p>Tu pedido <strong>#${data.orderNumber || data.orderId}</strong> ha sido completado y entregado con éxito.</p>
          <p>Tu opinión es muy valiosa para nosotros y para <strong>${data.restaurantName || "el restaurante"}</strong>.</p>
        `,
        actionButton: {
          text: "Calificar el Servicio",
          url: data.appUrl || "http://localhost:5173/profile",
          bgColor: "#10b981",
        },
      });
      return { subject, templatePath: "customer/order-delivered", html };
    }

    case NotificationEvent.CUSTOMER_PLUS_ENDING: {
      const subject = `Tu GoEats Plus termina el ${data.date}`;
      const html = renderBaseLayout({
        title: "Tu Plus está por terminar",
        recipientName,
        badge: "GOEATS PLUS",
        contentHtml: `
          <p>Tu Plus termina el <strong>${data.date}</strong>. No se renueva solo ni se te cobra nada.</p>
          <p>Si lo renuevas antes, los días que te quedan se suman al nuevo período.</p>
        `,
        actionButton: { text: "Renovar Plus", url: data.appUrl },
      });
      return { subject, templatePath: "customer/plus-ending", html };
    }

    case NotificationEvent.RESTAURANT_PLAN_NOTICE: {
      const html = renderBaseLayout({
        title: data.title,
        recipientName,
        badge: "SUSCRIPCIÓN",
        contentHtml: `<p>${data.text}</p>`,
        actionButton: { text: "Ver mi suscripción", url: data.appUrl },
      });
      return { subject: data.title, templatePath: "restaurant/plan-notice", html };
    }

    case NotificationEvent.RESTAURANT_PROMO_ENDING: {
      const subject = data.ended ? "Tu local se quedó sin su promoción" : `Tu promoción termina el ${data.date}`;
      const html = renderBaseLayout({
        title: data.ended ? "Falta tu plato en promoción" : "Tu promoción está por terminar",
        recipientName,
        badge: "PROMOCIONES",
        contentHtml: `
          <p>${data.ended ? `La promoción terminó el <strong>${data.date}</strong>.` : `La promoción termina el <strong>${data.date}</strong>.`}</p>
          <p>Cada local mantiene al menos <strong>${data.min}</strong> ${data.min === 1 ? "plato" : "platos"} en promoción para todos, con un precio aún mejor para clientes Plus. Tú eliges el plato, los precios y la fecha.</p>
        `,
        actionButton: { text: "Elegir el plato", url: data.appUrl },
      });
      return { subject, templatePath: "restaurant/promo-ending", html };
    }

    case NotificationEvent.ORDER_CANCELLED: {
      const subject = `Pedido #${data.orderNumber || data.orderId} cancelado — Go Eats`;
      const html = renderBaseLayout({
        title: `Aviso sobre tu pedido #${data.orderNumber || data.orderId}`,
        recipientName,
        badge: "CANCELADO",
        badgeColor: "#ef4444",
        contentHtml: `
          <p>Lamentamos informarte que tu pedido <strong>#${data.orderNumber || data.orderId}</strong> ha sido cancelado.</p>
          ${data.reason ? `<div class="card-box" style="background-color: #fef2f2; border-color: #fecaca; color: #991b1b;"><p style="margin: 0; font-size: 13px;"><strong>Motivo:</strong> ${data.reason}</p></div>` : ""}
          <p>Si realizaste el pago en línea, la devolución o anulación de la transacción se procesará automáticamente.</p>
        `,
        actionButton: {
          text: "Ver Detalles",
          url: data.appUrl || "http://localhost:5173/profile",
          bgColor: "#64748b",
        },
      });
      return { subject, templatePath: "customer/order-cancelled", html };
    }

    // ==========================================
    // REPARTIDORES
    // ==========================================
    case NotificationEvent.DRIVER_WELCOME: {
      const subject = `¡Bienvenido al equipo de Repartidores Go Eats, ${recipientName}!`;
      const html = renderBaseLayout({
        title: `Cuenta de Repartidor Creada`,
        recipientName,
        badge: "DRIVER GO EATS",
        badgeColor: "#f59e0b",
        contentHtml: `
          <p>Gracias por postular como motorizado en la plataforma Go Eats. Tu perfil ha sido registrado y está a la espera de la validación de tus datos y documentos por el equipo administrativo.</p>
          <div class="card-box">
            <p style="margin: 0; font-size: 13px;">Tan pronto como tu cuenta sea aprobada, podrás activar el modo en línea y comenzar a generar ganancias con cada entrega.</p>
          </div>
        `,
        actionButton: {
          text: "Ir al Panel de Repartidor",
          url: "http://localhost:5173/driver",
          bgColor: "#f59e0b",
        },
      });
      return { subject, templatePath: "driver/welcome", html };
    }

    case NotificationEvent.DRIVER_APPROVED: {
      const subject = ` ¡Tu cuenta de repartidor ha sido APROBADA! — Go Eats`;
      const html = renderBaseLayout({
        title: `¡Felicidades! Ya puedes comenzar a repartir`,
        recipientName,
        badge: "APROBADO",
        badgeColor: "#10b981",
        contentHtml: `
          <p>Tu solicitud como motorizado en Go Eats ha sido revisada y <strong>aprobada oficialmente</strong>.</p>
          <p>Recuerda mantener tu app abierta, tu saldo de billetera con saldo disponible y tu equipo de protección siempre listo.</p>
        `,
        actionButton: {
          text: "Conectarse y Recibir Pedidos",
          url: "http://localhost:5173/driver",
          bgColor: "#10b981",
        },
      });
      return { subject, templatePath: "driver/approved", html };
    }

    case NotificationEvent.DRIVER_REJECTED: {
      const subject = `Estado de tu solicitud de repartidor — Go Eats`;
      const html = renderBaseLayout({
        title: `Actualización sobre tu solicitud`,
        recipientName,
        badge: "SOLICITUD NO APROBADA",
        badgeColor: "#ef4444",
        contentHtml: `
          <p>Agradecemos tu interés en formar parte de Go Eats. Por el momento, tu solicitud no ha podido ser aprobada.</p>
          ${data.reason ? `<div class="card-box" style="background-color: #fef2f2; border-color: #fecaca; color: #991b1b;"><p style="margin: 0; font-size: 13px;"><strong>Detalle:</strong> ${data.reason}</p></div>` : ""}
        `,
        actionButton: {
          text: "Contactar a Soporte",
          url: "http://localhost:5173",
          bgColor: "#64748b",
        },
      });
      return { subject, templatePath: "driver/rejected", html };
    }

    case NotificationEvent.DRIVER_NEW_ORDER: {
      const subject = ` ¡Nuevo pedido disponible para entrega #${data.orderNumber || data.orderId}! — Go Eats`;
      const html = renderBaseLayout({
        title: `Nuevo pedido asignado`,
        recipientName,
        badge: "NUEVO SERVICIO",
        badgeColor: "#6366f1",
        contentHtml: `
          <p>Tienes una nueva orden disponible para recoger:</p>
          <div class="card-box">
            <p style="margin: 4px 0; font-size: 13px;"><strong>Restaurante:</strong> ${data.restaurantName}</p>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Dirección retiro:</strong> ${data.restaurantAddress || "Ver en app"}</p>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Destino entrega:</strong> ${data.deliveryAddress || "Ver en app"}</p>
            <p style="margin: 4px 0; font-size: 14px; font-weight: 700; color: #10b981;"><strong>Tu ganancia estimada:</strong> $${Number(data.driverEarnings || 0).toFixed(2)}</p>
          </div>
        `,
        actionButton: {
          text: "Ver y Tomar Pedido",
          url: "http://localhost:5173/driver",
          bgColor: "#6366f1",
        },
      });
      return { subject, templatePath: "driver/new-order", html };
    }

    // ==========================================
    // RESTAURANTES
    // ==========================================
    case NotificationEvent.RESTAURANT_APPLICATION_RECEIVED: {
      const subject = `Solicitud de local recibida: ${data.restaurantName} — Go Eats`;
      const html = renderBaseLayout({
        title: `Hemos recibido la solicitud de tu local`,
        recipientName,
        badge: "SOLICITUD EN PROCESO",
        badgeColor: "#3b82f6",
        contentHtml: `
          <p>¡Gracias por querer formar parte de la red de locales gastronómicos de Go Eats!</p>
          <p>Hemos recibido los datos de registro de <strong>${data.restaurantName}</strong>. Nuestro equipo de soporte y administradores está revisando la información suministrada.</p>
          <div class="card-box">
            <p style="margin: 0; font-size: 13px; color: #64748b;">El tiempo de revisión habitual es de <strong>24 a 48 horas laborales</strong>. Te notificaremos inmediatamente en cuanto esté habilitado para vender.</p>
          </div>
        `,
        actionButton: {
          text: "Ver Panel del Restaurante",
          url: "http://localhost:5173/admin",
        },
      });
      return { subject, templatePath: "restaurant/application-received", html };
    }

    case NotificationEvent.RESTAURANT_UNDER_REVIEW: {
      const subject = `Tu local ${data.restaurantName} está en revisión — Go Eats`;
      const html = renderBaseLayout({
        title: `Tu restaurante se encuentra en fase de validación`,
        recipientName,
        badge: "EN REVISIÓN",
        badgeColor: "#f59e0b",
        contentHtml: `
          <p>Un administrador de Go Eats está validando la información fiscal, menú y configuración de entrega de <strong>${data.restaurantName}</strong>.</p>
          <p>Si necesitamos algún documento adicional, te lo solicitaremos por este medio.</p>
        `,
        actionButton: {
          text: "Ir a mi Panel",
          url: "http://localhost:5173/admin",
          bgColor: "#f59e0b",
        },
      });
      return { subject, templatePath: "restaurant/under-review", html };
    }

    case NotificationEvent.RESTAURANT_APPROVED: {
      const subject = ` ¡Tu local ${data.restaurantName} fue APROBADO! — Go Eats`;
      const html = renderBaseLayout({
        title: `¡Felicidades! Tu restaurante ya está activo`,
        recipientName,
        badge: "RESTAURANTE ACTIVO",
        badgeColor: "#10b981",
        contentHtml: `
          <p>Nos complace informarte que <strong>${data.restaurantName}</strong> ha sido aprobado con éxito por nuestro equipo administrativo.</p>
          <p>A partir de este instante, tu menú es visible para miles de clientes en la app y puedes comenzar a recibir pedidos en vivo tanto a domicilio como por código QR en mesa.</p>
          
          <div class="card-box" style="background-color: #ecfdf5; border-color: #a7f3d0;">
            <p style="margin: 0 0 6px 0; font-weight: 700; color: #065f46;">Próximos pasos recomendados:</p>
            <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #047857;">
              <li>Carga tus mejores fotos en cada plato para maximizar ventas.</li>
              <li>Revisa tus horarios de atención en la sección de Ajustes.</li>
              <li>Imprime los códigos QR de tus mesas para autoservicio.</li>
            </ul>
          </div>
        `,
        actionButton: {
          text: "Acceder a mi Panel de Control",
          url: "http://localhost:5173/admin",
          bgColor: "#10b981",
        },
      });
      return { subject, templatePath: "restaurant/approved", html };
    }

    case NotificationEvent.RESTAURANT_REJECTED: {
      const subject = `Solicitud de local no aprobada: ${data.restaurantName} — Go Eats`;
      const html = renderBaseLayout({
        title: `Aviso sobre la postulación de tu local`,
        recipientName,
        badge: "NO APROBADO",
        badgeColor: "#ef4444",
        contentHtml: `
          <p>Tras revisar la postulación para <strong>${data.restaurantName}</strong>, lamentamos informarte que en esta ocasión no cumple con los criterios de admisión para operar en la plataforma.</p>
          ${data.reason ? `<div class="card-box" style="background-color: #fef2f2; border-color: #fecaca; color: #991b1b;"><p style="margin: 0; font-size: 13px;"><strong>Motivo:</strong> ${data.reason}</p></div>` : ""}
          <p>Puedes corregir la información requerida o contactar a soporte si consideras que se trata de un error.</p>
        `,
        actionButton: {
          text: "Contactar a Soporte",
          url: "http://localhost:5173",
          bgColor: "#64748b",
        },
      });
      return { subject, templatePath: "restaurant/rejected", html };
    }

    case NotificationEvent.RESTAURANT_SUSPENDED: {
      const subject = `Tu local está suspendido: ${data.restaurantName} — Go Eats`;
      const html = renderBaseLayout({
        title: `Tu local está suspendido`,
        recipientName,
        badge: "SUSPENDIDO",
        badgeColor: "#ef4444",
        contentHtml: `
          <p><strong>${data.restaurantName}</strong> ya no aparece en Go Eats y no recibe pedidos. Tus datos siguen guardados.</p>
          ${data.reason ? `<div class="card-box" style="background-color: #fef2f2; border-color: #fecaca; color: #991b1b;"><p style="margin: 0; font-size: 13px;"><strong>Motivo:</strong> ${data.reason}</p></div>` : ""}
          <p>Escríbenos a soporte para resolverlo.</p>
        `,
        actionButton: {
          text: "Contactar a Soporte",
          url: "http://localhost:5173",
          bgColor: "#64748b",
        },
      });
      return { subject, templatePath: "restaurant/suspended", html };
    }

    case NotificationEvent.RESTAURANT_NEW_ORDER: {
      const subject = ` ¡Nuevo pedido #${data.orderNumber || data.orderId} recibido! — Go Eats`;
      const html = renderBaseLayout({
        title: `¡Tienes una nueva comanda entrante!`,
        recipientName,
        badge: "NUEVO PEDIDO",
        badgeColor: "#ff4757",
        contentHtml: `
          <p>Se ha registrado un nuevo pedido para <strong>${data.restaurantName}</strong>.</p>
          <div class="card-box">
            <p style="margin: 4px 0; font-size: 13px;"><strong>Cliente:</strong> ${data.customerName || "Cliente Go Eats"}</p>
            <p style="margin: 4px 0; font-size: 13px;"><strong>Tipo de orden:</strong> ${data.orderType || "DELIVERY"}</p>
            <p style="margin: 4px 0; font-size: 14px; font-weight: 700; color: #10b981;"><strong>Total orden:</strong> $${Number(data.orderTotal || 0).toFixed(2)}</p>
            ${Number(data.shippingToDriver || 0) > 0 ? `<p style="margin: 4px 0; font-size: 13px;">Debes haber recibido $${(Number(data.orderTotal || 0) - Number(data.shippingToDriver)).toFixed(2)}. El envío de $${Number(data.shippingToDriver).toFixed(2)} lo cobra el motorizado.</p>` : ""}
          </div>
          <p>Ingresa de inmediato al panel POS o KDS de cocina para aceptar y preparar los platillos.</p>
        `,
        actionButton: {
          text: "Abrir Comanda en POS",
          url: "http://localhost:5173/admin",
        },
      });
      return { subject, templatePath: "restaurant/new-order", html };
    }

    case NotificationEvent.CUSTOMER_PLUS_APPROVED: {
      const subject = "Tu membresía GoEats Plus ya está activa";
      const html = renderBaseLayout({
        title: "Bienvenido a GoEats Plus",
        recipientName,
        badge: "GoEats Plus",
        contentHtml: `
          <p>Tu pago de <strong>$${Number(data.amount || 0).toFixed(2)}</strong> (${escapeHtml(String(data.planName || "GoEats Plus"))}) fue aprobado.</p>
          <div class="card-box">
            <p style="margin:0 0 6px 0;font-weight:700;color:#18181b;">Tus beneficios activos:</p>
            <ul style="margin:0;padding-left:18px;font-size:13.5px;color:#3f3f46;">
              <li>Envíos gratis en entregas a domicilio participantes.</li>
              <li>Precios exclusivos Plus en platos promocionados.</li>
            </ul>
          </div>
        `,
        actionButton: { text: "Explorar restaurantes", url: `${appBaseUrl()}/restaurants` },
      });
      return { subject, templatePath: "customer/plus-approved", html };
    }

    case NotificationEvent.CUSTOMER_PLUS_REJECTED: {
      const subject = "No pudimos aprobar tu pago de GoEats Plus";
      const html = renderBaseLayout({
        title: "Revisa tu comprobante de GoEats Plus",
        recipientName,
        badge: "Pago rechazado",
        contentHtml: `
          <p>No pudimos validar tu comprobante por <strong>$${Number(data.amount || 0).toFixed(2)}</strong> para <strong>${escapeHtml(String(data.planName || "GoEats Plus"))}</strong>.</p>
          ${data.reason ? `<div class="card-box"><p style="margin:0;"><strong>Motivo:</strong> ${escapeHtml(String(data.reason))}</p></div>` : ""}
          <p>Verifica la imagen o transferencia y vuelve a enviar tu solicitud desde GoEats.</p>
        `,
        actionButton: { text: "Volver a enviar comprobante", url: `${appBaseUrl()}/plus` },
      });
      return { subject, templatePath: "customer/plus-rejected", html };
    }

    case NotificationEvent.DRIVER_RECHARGE_APPROVED: {
      const subject = `Recarga aprobada: +$${Number(data.amount || 0).toFixed(2)} en tu billetera — GoEats`;
      const html = renderBaseLayout({
        title: "Tu recarga de saldo fue acreditada",
        recipientName,
        badge: "Billetera motorizado",
        contentHtml: `
          <p>Aprobamos tu comprobante de recarga y el dinero ya está disponible en tu billetera de repartidor.</p>
          <div class="card-box">
            <p style="margin:4px 0;"><strong>Monto acreditado:</strong> $${Number(data.amount || 0).toFixed(2)}</p>
            <p style="margin:4px 0;"><strong>Plan / tarjeta:</strong> ${escapeHtml(String(data.planName || "Recarga de saldo"))}</p>
          </div>
          <p>Ya puedes aceptar nuevos pedidos disponibles en tu zona.</p>
        `,
        actionButton: { text: "Ir a mi panel de reparto", url: `${appBaseUrl()}/delivery` },
      });
      return { subject, templatePath: "driver/recharge-approved", html };
    }

    case NotificationEvent.DRIVER_RECHARGE_REJECTED: {
      const subject = "Recarga de billetera rechazada — GoEats";
      const html = renderBaseLayout({
        title: "No pudimos validar tu recarga",
        recipientName,
        badge: "Billetera motorizado",
        contentHtml: `
          <p>Tu solicitud de recarga por <strong>$${Number(data.amount || 0).toFixed(2)}</strong> no fue aprobada.</p>
          ${data.reason ? `<div class="card-box"><p style="margin:0;"><strong>Motivo:</strong> ${escapeHtml(String(data.reason))}</p></div>` : ""}
          <p>Por favor revisa tu comprobante y envía una nueva solicitud desde la sección Recargar.</p>
        `,
        actionButton: { text: "Enviar recarga nuevamente", url: `${appBaseUrl()}/delivery?tab=saas_plans` },
      });
      return { subject, templatePath: "driver/recharge-rejected", html };
    }

    case NotificationEvent.RESTAURANT_PLAN_APPROVED: {
      const subject = `Pago de plan aprobado para ${data.restaurantName || "tu local"} — GoEats`;
      const html = renderBaseLayout({
        title: "Tu suscripción está al día",
        recipientName,
        badge: "Plan restaurante",
        contentHtml: `
          <p>Aprobamos el pago de <strong>$${Number(data.amount || 0).toFixed(2)}</strong> correspondiente a <strong>${escapeHtml(String(data.planName || "Plan restaurante"))}</strong> para <strong>${escapeHtml(String(data.restaurantName || "tu restaurante"))}</strong>.</p>
          <p>Tu cupo mensual y vigencia ya están actualizados en tu panel.</p>
        `,
        actionButton: { text: "Ver mi suscripción", url: `${appBaseUrl()}/settings?tab=suscripcion` },
      });
      return { subject, templatePath: "restaurant/plan-approved", html };
    }

    case NotificationEvent.RESTAURANT_PLAN_REJECTED: {
      const subject = `Pago de plan rechazado para ${data.restaurantName || "tu local"} — GoEats`;
      const html = renderBaseLayout({
        title: "No pudimos validar el pago de tu plan",
        recipientName,
        badge: "Plan restaurante",
        contentHtml: `
          <p>No pudimos aprobar el comprobante por <strong>$${Number(data.amount || 0).toFixed(2)}</strong> de <strong>${escapeHtml(String(data.restaurantName || "tu restaurante"))}</strong>.</p>
          ${data.reason ? `<div class="card-box"><p style="margin:0;"><strong>Motivo:</strong> ${escapeHtml(String(data.reason))}</p></div>` : ""}
          <p>Revisa tu transferencia y vuelve a subir el comprobante desde Ajustes → Suscripción.</p>
        `,
        actionButton: { text: "Revisar mi suscripción", url: `${appBaseUrl()}/settings?tab=suscripcion` },
      });
      return { subject, templatePath: "restaurant/plan-rejected", html };
    }

    default: {
      const subject = `Notificación de GoEats`;
      const html = renderBaseLayout({
        title: "Actualización de tu cuenta GoEats",
        recipientName,
        contentHtml: `<p>${escapeHtml(String(data.message || "Tienes una nueva notificación de tu servicio en GoEats."))}</p>`,
      });
      return { subject, templatePath: "common/general", html };
    }
  }
}

export interface EmailTemplateCatalogEntry {
  key: string;
  role: "CUSTOMER" | "RESTAURANT" | "DRIVER";
  label: string;
  description: string;
  sampleData: Record<string, unknown>;
}

export const EMAIL_TEMPLATE_CATALOG: EmailTemplateCatalogEntry[] = [
  // Clientes
  { key: NotificationEvent.CUSTOMER_WELCOME, role: "CUSTOMER", label: "Bienvenida de cliente", description: "Al registrarse una cuenta nueva.", sampleData: {} },
  { key: NotificationEvent.CUSTOMER_PASSWORD_RESET, role: "CUSTOMER", label: "Recuperar contraseña", description: "Enlace temporal de recuperación.", sampleData: { resetUrl: "https://goeats.ec/nueva-contrasena?token=demo" } },
  { key: NotificationEvent.ORDER_CREATED, role: "CUSTOMER", label: "Pedido recibido", description: "Confirmación inicial al realizar un pedido.", sampleData: { orderNumber: 1042, restaurantName: "Maku Sushi", orderTotal: 18.5, deliveryAddress: "10 de Agosto y 24 de Mayo" } },
  { key: NotificationEvent.ORDER_ACCEPTED, role: "CUSTOMER", label: "Pedido aceptado", description: "Cuando el restaurante acepta el pedido.", sampleData: { orderNumber: 1042, restaurantName: "Maku Sushi" } },
  { key: NotificationEvent.ORDER_ON_THE_WAY, role: "CUSTOMER", label: "Pedido en camino", description: "Cuando el motorizado retira la comida.", sampleData: { orderNumber: 1042, restaurantName: "Maku Sushi", driverName: "Carlos Méndez" } },
  { key: NotificationEvent.ORDER_DELIVERED, role: "CUSTOMER", label: "Pedido entregado", description: "Confirmación final e invitación a calificar.", sampleData: { orderNumber: 1042, restaurantName: "Maku Sushi" } },
  { key: NotificationEvent.CUSTOMER_PLUS_APPROVED, role: "CUSTOMER", label: "GoEats Plus activado", description: "Al aprobarse el pago de GoEats Plus.", sampleData: { planName: "Plus mensual", amount: 4.99 } },
  { key: NotificationEvent.CUSTOMER_PLUS_REJECTED, role: "CUSTOMER", label: "Pago Plus rechazado", description: "Cuando el comprobante de Plus se rechaza con motivo.", sampleData: { planName: "Plus mensual", amount: 4.99, reason: "Comprobante borroso o ilegible" } },
  { key: "SRI_INVOICE", role: "CUSTOMER", label: "Factura electrónica SRI", description: "Envío automático de PDF RIDE y XML autorizado.", sampleData: { businessName: "Maku Sushi", invoiceNumber: "001-001-000000125", isTest: false } },

  // Restaurantes
  { key: NotificationEvent.RESTAURANT_APPLICATION_RECEIVED, role: "RESTAURANT", label: "Solicitud de local recibida", description: "Al postular un nuevo restaurante.", sampleData: { restaurantName: "Maku Sushi" } },
  { key: NotificationEvent.RESTAURANT_APPROVED, role: "RESTAURANT", label: "Restaurante aprobado", description: "Cuando SuperAdmin aprueba el local o sucursal.", sampleData: { restaurantName: "Maku Sushi" } },
  { key: NotificationEvent.RESTAURANT_REJECTED, role: "RESTAURANT", label: "Solicitud rechazada", description: "Con motivo detallado para corregir.", sampleData: { restaurantName: "Maku Sushi", reason: "Falta completar la dirección del RUC." } },
  { key: NotificationEvent.RESTAURANT_NEW_ORDER, role: "RESTAURANT", label: "Nuevo pedido recibido", description: "Aviso al dueño cuando entra un pedido.", sampleData: { orderNumber: 1042, restaurantName: "Maku Sushi", customerName: "Ana Pérez", orderType: "DELIVERY", orderTotal: 18.5, shippingToDriver: 2.0 } },
  { key: NotificationEvent.RESTAURANT_PLAN_APPROVED, role: "RESTAURANT", label: "Pago de plan aprobado", description: "Al aprobarse la suscripción del local.", sampleData: { restaurantName: "Maku Sushi", planName: "Plan Básico (Mensual)", amount: 12 } },
  { key: NotificationEvent.RESTAURANT_PLAN_REJECTED, role: "RESTAURANT", label: "Pago de plan rechazado", description: "Cuando se rechaza un comprobante de plan.", sampleData: { restaurantName: "Maku Sushi", planName: "Plan Básico (Mensual)", amount: 12, reason: "Monto no coincide con el plan" } },
  { key: NotificationEvent.RESTAURANT_PLAN_NOTICE, role: "RESTAURANT", label: "Aviso de plan / vencimiento", description: "Recordatorios a 7, 3 y 1 día de vencer.", sampleData: { restaurantName: "Maku Sushi", title: "Tu suscripción termina en 3 días", text: "Renueva tu plan desde Ajustes → Suscripción para seguir operando sin interrupciones." } },

  // Motorizados
  { key: NotificationEvent.DRIVER_WELCOME, role: "DRIVER", label: "Bienvenida de motorizado", description: "Al registrarse un nuevo repartidor.", sampleData: {} },
  { key: NotificationEvent.DRIVER_APPROVED, role: "DRIVER", label: "Motorizado aprobado", description: "Cuenta habilitada para tomar pedidos.", sampleData: {} },
  { key: NotificationEvent.DRIVER_NEW_ORDER, role: "DRIVER", label: "Nuevo pedido asignado", description: "Detalle de retiro y entrega.", sampleData: { orderNumber: 1042, restaurantName: "Maku Sushi", deliveryAddress: "10 de Agosto y 24 de Mayo" } },
  { key: NotificationEvent.DRIVER_RECHARGE_APPROVED, role: "DRIVER", label: "Recarga de saldo aprobada", description: "Confirmación de crédito en billetera.", sampleData: { planName: "Recarga $10", amount: 10 } },
  { key: NotificationEvent.DRIVER_RECHARGE_REJECTED, role: "DRIVER", label: "Recarga de saldo rechazada", description: "Con el motivo elegido por SuperAdmin.", sampleData: { planName: "Recarga $10", amount: 10, reason: "Transferencia no recibida en el banco" } },
];
