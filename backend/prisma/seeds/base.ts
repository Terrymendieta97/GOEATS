import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const DOCUMENT_TYPES = [
  { name: "FACTURA", code: "01" },
  { name: "NOTA DE VENTA", code: "02" },
  { name: "LIQUIDACION DE COMPRA", code: "03" },
  { name: "TICKET", code: "09" },
];
const UNITS = ["Unidad", "Kilo", "Gramo", "Litro", "Mililitro", "Libra", "Onza"];
const SUPPLY_CATEGORIES = ["Abarrotes", "Bebidas", "Carnes", "Verduras", "Lácteos", "Especias", "Otros"];
const FOOD_CATEGORIES = [
  { name: "Pollo", description: "Pollo frito, asado y crujiente" },
  { name: "Hamburguesas", description: "Hamburguesas a la parrilla y smash" },
  { name: "Pizza", description: "Pizzas artesanales y al horno" },
  { name: "Sushi", description: "Rolls de sushi y cocina japonesa" },
  { name: "Mexicana", description: "Tacos, burritos y quesadillas" },
  { name: "Saludable", description: "Ensaladas, bowls y comida fitness" },
  { name: "Postres", description: "Tortas, helados y repostería" },
  { name: "China", description: "Chifa, arroz relleno y tallarines" },
  { name: "BBQ", description: "Parrilladas y cortes de carne" },
  { name: "Comida rápida", description: "Combos rápidos y snacks" },
  { name: "Italiana", description: "Pastas y especialidades italianas" },
  { name: "Sandwiches", description: "Sándwiches y bocadillos calientes" },
  { name: "Bebidas", description: "Refrescos, cafés y batidos" },
];

export const DEFAULT_PLAN_TIERS = [
  {
    code: "FREE",
    name: "Gratis",
    description: "Ideal para empezar: hasta 100 pedidos completados y 100 facturas al mes.",
    sortOrder: 0,
    isFree: true,
    monthlyPrice: 0,
    annualPrice: 0,
    branchMonthlyPrice: 0,
    branchAnnualPrice: 0,
    maxOrdersPerMonth: 100,
    maxInvoicesPerMonth: 100,
  },
  {
    code: "BASIC",
    name: "Básico",
    description: "Para locales en crecimiento con hasta 300 pedidos completados y 300 facturas al mes.",
    sortOrder: 1,
    isFree: false,
    monthlyPrice: 12,
    annualPrice: 120,
    branchMonthlyPrice: 5,
    branchAnnualPrice: 50,
    maxOrdersPerMonth: 300,
    maxInvoicesPerMonth: 300,
  },
  {
    code: "GROWTH",
    name: "Crecimiento",
    description: "Para restaurantes con alto movimiento: hasta 800 pedidos completados y 800 facturas al mes.",
    sortOrder: 2,
    isFree: false,
    monthlyPrice: 25,
    annualPrice: 250,
    branchMonthlyPrice: 8,
    branchAnnualPrice: 80,
    maxOrdersPerMonth: 800,
    maxInvoicesPerMonth: 800,
  },
  {
    code: "UNLIMITED",
    name: "Ilimitado",
    description: "Sin topes: pedidos completados ilimitados y facturación electrónica ilimitada.",
    sortOrder: 3,
    isFree: false,
    monthlyPrice: 45,
    annualPrice: 450,
    branchMonthlyPrice: 12,
    branchAnnualPrice: 120,
    maxOrdersPerMonth: null,
    maxInvoicesPerMonth: null,
  },
];

// What every database needs to work, also the real one: no accounts and no sample restaurants.
// It can run again without repeating anything. Returns the id of each food category by its name
export async function seedBase(prisma: PrismaClient) {
  for (const [index, type] of DOCUMENT_TYPES.entries()) {
    await prisma.documentType.upsert({ where: { id: index + 1 }, update: type, create: { id: index + 1, ...type } });
  }
  for (const [index, name] of UNITS.entries()) {
    await prisma.unitOfMeasure.upsert({ where: { id: index + 1 }, update: { name }, create: { id: index + 1, name } });
  }
  for (const [index, name] of SUPPLY_CATEGORIES.entries()) {
    await prisma.supplyCategory.upsert({ where: { id: index + 1 }, update: { name }, create: { id: index + 1, name } });
  }
  const foodIds: Record<string, number> = {};
  for (const data of FOOD_CATEGORIES) {
    const found = await prisma.saaSCategory.findFirst({ where: { name: data.name } });
    foodIds[data.name] = (found ?? (await prisma.saaSCategory.create({ data }))).id;
  }
  for (const tier of DEFAULT_PLAN_TIERS) {
    await prisma.restaurantPlanTier.upsert({
      where: { code: tier.code },
      update: {},
      create: tier,
    });
  }
  return foodIds;
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedBase(prisma)
    .then(() => console.log("Listo: comprobantes, unidades y categorías. No se creó ninguna cuenta ni restaurante."))
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
