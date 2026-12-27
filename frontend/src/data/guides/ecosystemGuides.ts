import type { RoleGuidePack } from "../../utils/tourTypes";

export const driverGuide: RoleGuidePack = {
  role: "MOTORIZADO",
  roleTitle: "Motorizado",
  welcomeTitle: "Guía en vivo para Motorizados",
  welcomeSubtitle: "Recorre las 4 pestañas de tu panel de Reparto: Disponibles, En curso (PIN), Billetera y Recargas.",
  defaultTourId: "driver-flow",
  checklist: [
    { id: "d-balance", title: "1. Revisa tu saldo en Billetera", detail: "Necesitas saldo para pedidos normales; los pedidos Plus no te descuentan cargo y te dan bono.", route: "/delivery?tab=wallet", tourId: "driver-flow" },
    { id: "d-recharge", title: "2. Sabe cómo recargar saldo", detail: "Sube tu comprobante en Recargar y el administrador lo acredita en segundos.", route: "/delivery?tab=saas_plans", tourId: "driver-flow" },
    { id: "d-take", title: "3. Acepta pedidos listos cerca de ti", detail: "Verifica la distancia, el restaurante y tu ganancia antes de aceptar.", route: "/delivery?tab=available", tourId: "driver-flow" },
    { id: "d-route", title: "4. Activa Pedidos en mi ruta (opcional)", detail: "Recibe sugerencias de pedidos del mismo local o sector cercano mientras entregas.", route: "/delivery?tab=available", tourId: "driver-flow" },
    { id: "d-pin", title: "5. Entrega pidiendo el PIN de 4 dígitos", detail: "Confirma la entrega con el PIN del cliente para cerrar el viaje.", route: "/delivery?tab=active", tourId: "driver-flow" },
  ],
  tours: [
    {
      id: "driver-flow",
      title: "Tour completo de Motorizado (4 pestañas en vivo)",
      summary: "Recorre Pedidos disponibles, Entregas en curso, Mi Billetera y Recargas paso a paso.",
      duration: "2 min",
      steps: [
        {
          id: "df-1",
          title: "1. Pedidos disponibles cerca de ti",
          body: "Aquí aparecen los pedidos listos para recoger en tu zona. Antes de aceptar ves el restaurante, la distancia, cuánto pagas en local (si es efectivo) y tu ganancia neta.",
          route: "/delivery?tab=available",
          tip: "Mantén activada tu ubicación para recibir primero los pedidos más cercanos.",
        },
        {
          id: "df-route",
          title: "2. Pedidos en mi ruta (100% opcional)",
          body: "Enciende este interruptor en 1 toque si deseas que GoEats te sugiera otro pedido del mismo local o hacia un sector muy cercano mientras ya llevas una entrega. Puedes aceptarlo con «Sumar pedido» o ignorarlo con «Ahora no».",
          route: "/delivery?tab=available",
          target: '[data-tour="drv-route-toggle"]',
          tip: "Es totalmente opcional: si prefieres llevar un solo pedido a la vez, déjalo en OFF.",
        },
        {
          id: "df-2",
          title: "3. Entregas en curso y PIN de 4 dígitos",
          body: "Cuando aceptas un pedido pasa a esta pestaña con el mapa de ruta. Al retirar en el local, marca recogido; al llegar donde el cliente, pídele su PIN de 4 dígitos para completar la entrega.",
          route: "/delivery?tab=active",
          tip: "Si el pedido es GoEats Plus no cobras nada al cliente: GoEats acredita tu envío + bono directo a tu billetera.",
        },
        {
          id: "df-3",
          title: "4. Mi Billetera e historial",
          body: "Consulta tu saldo disponible, saldo reservado, movimientos de comisiones/bonos y el historial de todas tus entregas completadas.",
          route: "/delivery?tab=wallet",
        },
        {
          id: "df-4",
          title: "5. Recargar saldo",
          body: "Elige una tarjeta de recarga, transfiere a la cuenta de GoEats y sube la foto del comprobante. Apenas SuperAdmin lo aprueba, tu saldo se acredita al instante.",
          route: "/delivery?tab=saas_plans",
        },
      ],
    },
  ],
  faqs: [
    {
      id: "faq-d-recharge",
      question: "¿Cuánto demora en acreditarse una recarga de saldo?",
      answer: "Apenas subes el comprobante, llega en tiempo real a la bandeja rápida del administrador. En cuanto lo aprueba, tu saldo se actualiza al instante.",
      route: "/delivery?tab=saas_plans",
    },
    {
      id: "faq-d-route",
      question: "¿Cómo funciona Pedidos en mi ruta?",
      answer: "Si enciendes el interruptor «Pedidos en mi ruta», cuando ya lleves un pedido y salga otro del mismo local o hacia un sector muy cercano, verás una tarjeta rápida en «En curso» con tu ganancia extra. Es 100% opcional y puedes apagarlo cuando quieras.",
      route: "/delivery?tab=available",
    },
    {
      id: "faq-d-incident",
      question: "¿Qué hago si el cliente no contesta o hay un problema con la entrega?",
      answer: "Usa el botón de reportar incidencia dentro del pedido en curso para que el administrador de GoEats te asista de inmediato y proteja tu pago.",
      route: "/delivery?tab=active",
    },
  ],
};

export const customerGuide: RoleGuidePack = {
  role: "CUSTOMER",
  roleTitle: "Cliente",
  welcomeTitle: "Cómo pedir en GoEats paso a paso",
  welcomeSubtitle: "Recorre en vivo cómo elegir tu ubicación, pedir comida, seguir tu pedido con PIN y activar GoEats Plus.",
  defaultTourId: "customer-flow",
  checklist: [
    { id: "u-addr", title: "1. Configura tu ubicación en el mapa", detail: "Elige tu ciudad y marca tu puerta para ver solo restaurantes cercanos.", route: "/restaurants", tourId: "customer-flow" },
    { id: "u-profile", title: "2. Completa tu perfil y direcciones guardadas", detail: "Guarda Casa, Trabajo y tus datos de facturación.", route: "/customer/profile", tourId: "customer-flow" },
    { id: "u-track", title: "3. Sigue tus pedidos y ten listo tu PIN", detail: "Dicta tu PIN de 4 dígitos al motorizado al recibir.", route: "/customer/dashboard", tourId: "customer-flow" },
    { id: "u-plus", title: "4. Conoce GoEats Plus", detail: "Envíos gratis y precios especiales en platos promocionados.", route: "/plus", tourId: "customer-flow" },
  ],
  tours: [
    {
      id: "customer-flow",
      title: "Tour completo de Cliente (4 secciones en vivo)",
      summary: "Recorre Restaurantes, Mis Pedidos (seguimiento y PIN), Mi Perfil y GoEats Plus.",
      duration: "2 min",
      steps: [
        {
          id: "cf-1",
          title: "1. Restaurantes cerca de ti",
          body: "Escribe tu dirección o toca «Elegir en el mapa» (eligiendo primero tu ciudad y luego tu calle o tocando tu puerta) para ver solo los restaurantes que entregan en tu zona.",
          route: "/restaurants",
          tip: "Al entrar a un local puedes armar cajas/variedades, elegir domicilio o retiro y pagar en efectivo, transferencia o PayPhone (sin recargo).",
        },
        {
          id: "cf-2",
          title: "2. Mis Pedidos · Seguimiento en vivo y PIN",
          body: "Aquí sigues cada pedido en tiempo real (Preparando, En camino) y ves tu código PIN de 4 dígitos para entregárselo al motorizado al recibir tu comida.",
          route: "/customer/dashboard",
        },
        {
          id: "cf-3",
          title: "3. Mi Perfil y direcciones guardadas",
          body: "Administra tus direcciones frecuentes (Casa, Trabajo), tu número de teléfono y tu identificación (cédula/RUC) para facturas electrónicas.",
          route: "/customer/profile",
        },
        {
          id: "cf-4",
          title: "4. GoEats Plus",
          body: "Activa GoEats Plus para obtener envíos gratis en entregas participantes y descuentos exclusivos en platos promocionados.",
          route: "/plus",
        },
      ],
    },
  ],
  faqs: [
    {
      id: "faq-u-map",
      question: "No encuentro mi calle al escribirla, ¿qué hago?",
      answer: "Presiona «Elegir en el mapa», selecciona primero tu ciudad (ej. Loja, Quito, Machala) y luego busca tu calle o simplemente haz clic directo sobre tu puerta en el mapa.",
      route: "/restaurants",
    },
    {
      id: "faq-u-plus",
      question: "¿Qué beneficios tiene GoEats Plus?",
      answer: "Envío gratis en pedidos a domicilio participantes y precios exclusivos Plus en los platos promocionados por los restaurantes.",
      route: "/plus",
    },
  ],
};

export const superAdminGuide: RoleGuidePack = {
  role: "SUPER_ADMIN",
  roleTitle: "SuperAdmin",
  welcomeTitle: "Guía operativa de SuperAdmin",
  welcomeSubtitle: "Recorre en vivo las 13 subsecciones reales de Administración: Inicio, Pagos rápidos, Restaurantes, Planes, Entregas y más.",
  defaultTourId: "admin-daily-tour",
  checklist: [
    { id: "a-home", title: "1. Revisa Inicio → Por atender", detail: "Atiende primero pedidos sin motorizado, pagos pendientes y solicitudes nuevas.", route: "/admin/restaurants?tab=home", tourId: "admin-daily-tour" },
    { id: "a-payments", title: "2. Aprueba pagos en la bandeja rápida", detail: "Usa «Aprobar y siguiente» (o tecla A) para Planes, Recargas y Plus.", route: "/admin/restaurants?tab=saas_orders", tourId: "admin-daily-tour" },
    { id: "a-restaurants", title: "3. Gestiona restaurantes, IVA y Solo pedidos", detail: "Aprueba locales/sucursales y ajusta IVA o facturación SRI desde Opciones.", route: "/admin/restaurants?tab=restaurants", tourId: "admin-all-tabs" },
    { id: "a-plans", title: "4. Configura planes y campaña 1 año gratis", detail: "Define cupos de pedidos/facturas y la fecha límite de la promoción.", route: "/admin/restaurants?tab=restaurant_plans", tourId: "admin-all-tabs" },
  ],
  tours: [
    {
      id: "admin-daily-tour",
      title: "Tour 1 · Operación diaria y Pagos rápidos (5 secciones)",
      summary: "Lo esencial que revisas cada día: Inicio, Entregas, Bandeja rápida de Pagos, Restaurantes y Motorizados.",
      duration: "2 min",
      steps: [
        {
          id: "ad-home",
          title: "1. Inicio · Cola de prioridades (Por atender)",
          body: "Muestra arriba lo más urgente: pedidos sin motorizado, pagos pendientes separados por categoría (Planes, Recargas y Plus), restaurantes nuevos, motorizados e incidencias.",
          route: "/admin/restaurants?tab=home",
          target: "admin-home-todo",
        },
        {
          id: "ad-deliveries",
          title: "2. Entregas e Incidencias en vivo",
          body: "Supervisa pedidos esperando motorizado, pedidos en camino e incidencias reportadas donde debes liberar o retener el pago del repartidor.",
          route: "/admin/restaurants?tab=deliveries",
          target: "admin-deliveries",
        },
        {
          id: "ad-payments",
          title: "3. Pagos · Bandeja rápida en vista dividida",
          body: "Filtra por Planes de restaurantes, Recargas motorizados o Clientes Plus. Revisa el comprobante a la derecha y usa «Aprobar y siguiente» (o tecla A) para aprobar en 1 clic sin modales.",
          route: "/admin/restaurants?tab=saas_orders",
          target: "admin-payments-queue",
          tip: "Si hay alerta antifraude (doble recarga o solicitud antigua), marca la casilla de verificación antes de aprobar. Al rechazar puedes elegir un motivo rápido en 1 clic.",
        },
        {
          id: "ad-restaurants",
          title: "4. Restaurantes · Aprobaciones, IVA y Solo pedidos",
          body: "Aprueba o suspende locales y sucursales. En cada fila ves su IVA vigente (incluyendo feriado 8%) y en «Opciones» puedes cambiar su IVA o encender/apagar Facturación SRI en 1 clic.",
          route: "/admin/restaurants?tab=restaurants",
          target: "admin-restaurants",
        },
        {
          id: "ad-wallet",
          title: "5. Motorizados y billeteras",
          body: "Aprueba nuevos motorizados, revisa su saldo actual, recarga manualmente si hace falta o pausa cuentas.",
          route: "/admin/restaurants?tab=wallet",
          target: "admin-wallet",
        },
      ],
    },
    {
      id: "admin-all-tabs",
      title: "Tour 2 · Todas las subsecciones de Administración (13 secciones)",
      summary: "Recorrido completo por las 13 pestañas del panel SuperAdmin, incluyendo Suscripciones, Tarifas, Promociones, Correos y Avisos.",
      duration: "4 min",
      steps: [
        { id: "at-1", title: "1. Inicio", body: "Resumen en tiempo real de todo lo que requiere tu atención inmediata.", route: "/admin/restaurants?tab=home", target: "admin-home-todo" },
        { id: "at-2", title: "2. Entregas", body: "Pedidos sin motorizado, en curso e incidencias de reparto.", route: "/admin/restaurants?tab=deliveries", target: "admin-deliveries" },
        { id: "at-3", title: "3. Restaurantes", body: "Solicitudes de ingreso, sucursales, control rápido de IVA y modo Solo pedidos.", route: "/admin/restaurants?tab=restaurants", target: "admin-restaurants" },
        { id: "at-4", title: "4. Suscripciones (Planes de restaurantes)", body: "Configura los niveles (Gratis 100, Básico, Crecimiento, Ilimitado), la campaña de 1 año gratis, regala días o abre «Revisar pago» directo desde cada local.", route: "/admin/restaurants?tab=restaurant_plans", target: "admin-restaurant_plans" },
        { id: "at-5", title: "5. Motorizados", body: "Cuentas de repartidores, aprobaciones, saldos y recargas directas.", route: "/admin/restaurants?tab=wallet", target: "admin-wallet" },
        { id: "at-6", title: "6. Pagos (Bandeja rápida)", body: "Aprobación ultrarrápida de comprobantes de Planes, Recargas y Plus.", route: "/admin/restaurants?tab=saas_orders", target: "admin-payments-queue" },
        { id: "at-7", title: "7. Clientes", body: "Busca cualquier cuenta, resuelve cédulas repetidas o activa/desactiva GoEats Plus.", route: "/admin/restaurants?tab=saas_customers", target: "admin-saas_customers" },
        { id: "at-8", title: "8. Tarifas de envío", body: "Define tarifa base, precio por km, cargo al motorizado, bono Plus y radio de despacho.", route: "/admin/restaurants?tab=delivery", target: "admin-delivery" },
        { id: "at-9", title: "9. Planes y recargas (Plus / Motorizados)", body: "Crea o edita los planes GoEats Plus para clientes y las tarjetas de recarga para motorizados.", route: "/admin/restaurants?tab=saas_plans", target: "admin-saas_plans" },
        { id: "at-10", title: "10. Promociones", body: "Supervisa las promociones normales y Plus publicadas por los locales.", route: "/admin/restaurants?tab=promotions", target: "admin-promotions" },
        { id: "at-10b", title: "11. Cupones y campañas", body: "Crea campañas globales o por ciudad. Los restaurantes deciden si aceptan participar y suben en Recomendados mientras más participen.", route: "/admin/restaurants?tab=coupons", target: "admin-coupons" },
        { id: "at-11", title: "11. Categorías", body: "Administra categorías y subcategorías de comida con las que buscan los clientes.", route: "/admin/restaurants?tab=saas_categories", target: "admin-saas_categories" },
        { id: "at-12", title: "12. Correos", body: "Verifica la conexión SMTP y el historial de correos enviados por GoEats.", route: "/admin/restaurants?tab=emails", target: "admin-emails" },
        { id: "at-13", title: "13. Avisos (Notificaciones Push)", body: "Revisa el estado de envíos push y los dispositivos conectados.", route: "/admin/restaurants?tab=push", target: "admin-push" },
      ],
    },
  ],
  faqs: [
    {
      id: "faq-a-shortcuts",
      question: "¿Qué atajos de teclado funcionan en la bandeja de pagos?",
      answer: "Usa las flechas ↑ y ↓ para moverte por la cola y la tecla A para aprobar solicitudes pendientes que no tengan alerta antifraude.",
      route: "/admin/restaurants?tab=saas_orders",
    },
    {
      id: "faq-a-double",
      question: "¿Qué significa la alerta roja en una recarga de motorizado?",
      answer: "Significa que ya se acreditó ese mismo monto después de la solicitud, que lleva más de 3 días pendiente o que PayPhone no confirmó el cobro. Verifica en el banco antes de marcar la confirmación y aprobar.",
      route: "/admin/restaurants?tab=saas_orders",
    },
  ],
};
