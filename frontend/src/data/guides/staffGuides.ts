import type { RoleGuidePack } from "../../utils/tourTypes";

export const cashierGuide: RoleGuidePack = {
  role: "CAJERO",
  roleTitle: "Caja",
  welcomeTitle: "Guía en vivo para Caja",
  welcomeSubtitle: "Recorre una por una las 6 pantallas de Caja (turno, vender, pedidos en línea, mesas, reservas y ventas/SRI) mientras operas.",
  defaultTourId: "cashier-full",
  checklist: [
    { id: "c-open", title: "1. Abre tu turno de caja", detail: "Ingresa el monto inicial en efectivo para que tu arqueo cuadre al cierre.", route: "/cash", tourId: "cashier-full" },
    { id: "c-orders", title: "2. Revisa pedidos en línea y transferencias", detail: "Verifica el comprobante en tu banco antes de aprobar transferencias.", route: "/orders", tourId: "cashier-full" },
    { id: "c-pos", title: "3. Cobra en Mesas o Vender (POS)", detail: "Efectivo, tarjeta, transferencia o combinado, con división de cuentas.", route: "/tables", tourId: "cashier-full" },
    { id: "c-sales", title: "4. Gestiona Ventas y facturas SRI", detail: "Descarga PDFs RIDE o reintenta facturas pendientes en Ventas.", route: "/sales", tourId: "cashier-full" },
    { id: "c-close", title: "5. Cierra tu turno al terminar", detail: "Cuenta el efectivo físico y guarda el cierre de caja.", route: "/cash", tourId: "cashier-full" },
  ],
  tours: [
    {
      id: "cashier-full",
      title: "Tour completo de Caja (6 secciones paso a paso)",
      summary: "Recorre en vivo Caja, Vender (POS), Pedidos, Mesas, Reservas y Ventas sin bloquear tu trabajo.",
      duration: "3 min",
      steps: [
        {
          id: "cf-cash-open",
          title: "1. Caja · Abrir turno y movimientos",
          body: "Al comenzar tu jornada, abre tu turno de caja indicando el efectivo inicial. Aquí también registras cualquier ingreso o gasto de caja chica y, al final del día, realizas el cierre de caja.",
          route: "/cash",
          tip: "Abre tu turno ahora si aún no lo haces; todas tus ventas se irán sumando automáticamente.",
        },
        {
          id: "cf-pos",
          title: "2. Vender (POS rápido en mostrador)",
          body: "Usa esta pantalla para tomar y cobrar pedidos rápidos para llevar o consumo directo en mostrador, eligiendo platos, variedades y notas.",
          route: "/pos",
        },
        {
          id: "cf-orders",
          title: "3. Pedidos en línea (Domicilio y Para llevar)",
          body: "Aquí llegan los pedidos de los clientes desde GoEats. Si el pago fue por transferencia, abre la foto del comprobante y confírmalo en tu banco antes de aprobar. Los pagos con PayPhone ya entran confirmados.",
          route: "/orders",
          tip: "Apenas apruebas un pedido, pasa directo a Cocina.",
        },
        {
          id: "cf-tables",
          title: "4. Mesas · Cobrar y dividir cuentas",
          body: "Toca cualquier mesa ocupada para cobrar el total (efectivo, tarjeta, transferencia o combinado) o dividir la cuenta por persona o por platos. Si el local factura al SRI, elige el cliente y marca «Enviar factura electrónica al SRI».",
          route: "/tables",
          tip: "Si el local está en Modo Solo Pedidos, el cobro sale automáticamente como Ticket interno.",
        },
        {
          id: "cf-reservations",
          title: "5. Reservas",
          body: "Revisa y confirma las reservas de mesas hechas por clientes para coordinar con salón.",
          route: "/reservations",
        },
        {
          id: "cf-sales",
          title: "6. Ventas · Facturas SRI y PDFs",
          body: "Consulta todas las ventas cerradas del local. Puedes buscar por cliente o número de pedido, descargar el PDF RIDE de facturas autorizadas, facturar un ticket o reintentar un envío al SRI.",
          route: "/sales",
        },
      ],
    },
  ],
  faqs: [
    {
      id: "faq-c-50",
      question: "¿Por qué no me deja facturar a Consumidor Final más de $50?",
      answer: "Por normativa del SRI en Ecuador, toda factura superior a $50 debe llevar obligatoriamente la cédula o RUC real del cliente. Haz clic en «Cambiar» junto a Consumidor Final y busca o registra al cliente.",
      route: "/tables",
    },
    {
      id: "faq-c-discount",
      question: "¿Hasta cuánto descuento puedo aplicar como cajero?",
      answer: "Puedes aplicar hasta el 20% escribiendo siempre el motivo del descuento. Para descuentos mayores se requiere la cuenta del dueño.",
    },
    {
      id: "faq-c-onlyorders",
      question: "¿Por qué no aparece la opción de Factura SRI al cobrar?",
      answer: "Porque el dueño tiene activado el «Modo solo pedidos» en Ajustes → Facturación. Todos los cobros se registran directamente como Ticket interno.",
    },
  ],
};

export const kitchenGuide: RoleGuidePack = {
  role: "PRODUCCION",
  roleTitle: "Cocina",
  welcomeTitle: "Guía en vivo de Cocina",
  welcomeSubtitle: "Recibe pedidos en tiempo real, revisa variedades/notas y marca Listo para despachar sin demoras.",
  defaultTourId: "kitchen-flow",
  checklist: [
    { id: "k-screen", title: "1. Toca la pantalla una vez para activar el sonido", detail: "Los navegadores activan las alertas sonoras tras el primer clic.", route: "/kitchen", tourId: "kitchen-flow" },
    { id: "k-notes", title: "2. Revisa variedades, cajas y notas", detail: "Verifica rollos elegidos, ingredientes quitados o alergias.", route: "/kitchen", tourId: "kitchen-flow" },
    { id: "k-ready", title: "3. Marca «Listo» al terminar cada pedido", detail: "Avisa al mesero, al cliente para retirar o al motorizado.", route: "/kitchen", tourId: "kitchen-flow" },
  ],
  tours: [
    {
      id: "kitchen-flow",
      title: "Tour completo de Cocina (3 pasos clave)",
      summary: "Cómo leer los pedidos entrantes, verificar notas/variedades y despachar a tiempo.",
      duration: "1 min",
      steps: [
        {
          id: "kf-1",
          title: "1. Pantalla de pedidos en vivo",
          body: "Cada pedido aprobado (Mesa, Para llevar o Domicilio) aparece automáticamente aquí con sonido y reloj de tiempo transcurrido.",
          route: "/kitchen",
          tip: "Toca cualquier parte de la pantalla al iniciar tu turno para asegurar que suenen las alertas.",
        },
        {
          id: "kf-2",
          title: "2. Variedades, cajas y notas especiales",
          body: "Debajo de cada plato verás las variedades elegidas (por ejemplo, rollos de una caja o acompañamientos de un combo) y notas del cliente como «Sin cebolla».",
          route: "/kitchen",
        },
        {
          id: "kf-3",
          title: "3. Marcar Listo para entrega",
          body: "Cuando termines el plato o pedido, presiona Listo. En domicilios, esto avisa al motorizado asignado que ya puede retirar la comida.",
          route: "/kitchen",
        },
      ],
    },
  ],
  faqs: [
    {
      id: "faq-k-sound",
      question: "¿Por qué no suena la alerta cuando llega un pedido?",
      answer: "Los navegadores bloquean el sonido hasta que tocas la pantalla una vez. Haz clic en cualquier parte de Cocina al iniciar tu turno y revisa el volumen del dispositivo.",
    },
  ],
};

export const waiterGuide: RoleGuidePack = {
  role: "MOZO",
  roleTitle: "Mesero",
  welcomeTitle: "Guía en vivo para Mesero",
  welcomeSubtitle: "Recorre las 4 pantallas de atención en salón: Mesas, Vender, Pedidos y Reservas.",
  defaultTourId: "waiter-flow",
  checklist: [
    { id: "w-tables", title: "1. Revisa el mapa de Mesas y llamados QR", detail: "Atiende las mesas que solicitan mesero desde el código QR.", route: "/tables", tourId: "waiter-flow" },
    { id: "w-order", title: "2. Toma pedidos hacia Cocina", detail: "Agrega platos, variedades y notas sin duplicar lo ya enviado.", route: "/pos", tourId: "waiter-flow" },
    { id: "w-res", title: "3. Revisa las Reservas del día", detail: "Coordina mesas reservadas antes de asignarlas.", route: "/reservations", tourId: "waiter-flow" },
  ],
  tours: [
    {
      id: "waiter-flow",
      title: "Tour completo de Mesero (4 secciones)",
      summary: "Recorre en vivo Mesas, Vender (POS), Pedidos y Reservas.",
      duration: "2 min",
      steps: [
        {
          id: "wf-1",
          title: "1. Mesas y llamados desde QR",
          body: "Aquí ves todas las áreas y mesas del local. Las mesas ocupadas muestran el pedido abierto y las que llaman al mesero desde el QR se resaltan al instante.",
          route: "/tables",
          tip: "Toca una mesa para ver su cuenta, agregar platos nuevos o unir mesas si llega un grupo grande.",
        },
        {
          id: "wf-2",
          title: "2. Vender (tomar pedido rápido)",
          body: "También puedes tomar un pedido directo desde Vender eligiendo la mesa, las variedades de cada plato y notas para cocina.",
          route: "/pos",
        },
        {
          id: "wf-3",
          title: "3. Seguimiento de Pedidos",
          body: "En Pedidos revisas qué órdenes ya están marcadas como Listas por cocina para llevarlas de inmediato a la mesa.",
          route: "/orders",
        },
        {
          id: "wf-4",
          title: "4. Reservas",
          body: "Consulta las reservas confirmadas del turno para tener listas las mesas antes de que lleguen los comensales.",
          route: "/reservations",
        },
      ],
    },
  ],
  faqs: [
    {
      id: "faq-w-qr",
      question: "¿Qué hago si un cliente pide directo desde el QR de la mesa?",
      answer: "El pedido entra automáticamente a la mesa y a cocina (o a caja si el local usa «pagar antes de comer»). Solo debes llevarlo cuando cocina lo marque listo.",
    },
  ],
};
