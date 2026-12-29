import assert from "node:assert/strict";
import { before, test } from "node:test";
import { api, configError, login } from "./helpers.mjs";

// PostgreSQL gives the rows in any order when the query does not ask for one, and a changed row usually goes last.
// People look for table 2 and for the first dish in the same place every time
const { TEST_OTHER_OWNER_USER: USER, TEST_OTHER_OWNER_PASSWORD: PASSWORD, TEST_OTHER_SLUG: SLUG } = process.env;
const opts = { skip: configError || (USER && PASSWORD && SLUG ? false : "Faltan TEST_OTHER_OWNER_USER, TEST_OTHER_OWNER_PASSWORD y TEST_OTHER_SLUG.") };
let token;
const mine = async (method, path, body) => { const res = await api(method, `/api${path}`, { token, body }); assert.ok(res.status < 300, `${method} ${path}: ${res.status} ${res.text.slice(0, 200)}`); return res.json; };
const ids = (list) => list.map((x) => x.id);

before(async () => { if (!opts.skip) token = (await login(USER, PASSWORD)).token; });

test("las mesas y los salones no cambian de lugar al usarlos", opts, async () => {
  const read = async () => (await mine("GET", "/tables/dining-areas")).diningAreas;
  const area = (await mine("POST", "/tables/dining-areas", { name: `Orden ${Date.now()}` })).diningArea;
  for (const number of ["1", "2", "3"]) await mine("POST", "/tables", { number: `${number}-${Date.now() % 1e5}`, capacity: 4, diningAreaId: area.id });
  const before = await read();
  const first = before.find((a) => a.id === area.id).tables[0];
  await mine("PUT", `/tables/${first.id}`, { number: first.number, capacity: 6, diningAreaId: area.id });
  await mine("PUT", `/tables/dining-areas/${before[0].id}`, { name: before[0].name });
  const after = await read();
  assert.deepEqual(ids(after), ids(before), "los salones");
  assert.deepEqual(after.map((a) => ids(a.tables)), before.map((a) => ids(a.tables)), "las mesas");
});

test("los platos y las categorías no cambian de lugar al editarlos, ni para el dueño ni para el cliente", opts, async () => {
  const { category } = await mine("POST", "/menu/categories", { name: `Orden ${Date.now()}` });
  const dishes = [];
  for (const name of ["Uno", "Dos", "Tres"]) {
    const { menuItem } = await mine("POST", "/menu/items", { name: `${name} de orden`, categoryId: category.id });
    for (const size of ["Chico", "Grande"]) await mine("POST", "/menu/variants", { name: size, price: 5, menuItemId: menuItem.id });
    dishes.push(menuItem);
  }
  const places = async (path) => {
    const res = await mine("GET", path);
    return (res.categories ?? res.menu ?? res.restaurant.categories).filter((c) => c.items).map((c) => [c.id, c.items.map((i) => [i.id, ids(i.variants)])]);
  };
  const read = async () => ({ dueno: await places("/menu/categories"), cliente: await places(`/restaurants/public/catalog/${SLUG}`) });
  const before = await read();
  const own = before.dueno.find(([id]) => id === category.id)[1];
  await mine("PUT", `/menu/items/${dishes[0].id}`, { name: "Uno de orden, editado", categoryId: category.id });
  await mine("PUT", `/menu/variants/${own[0][1][0]}`, { name: "Chico", price: 6, menuItemId: dishes[0].id });
  await mine("PUT", `/menu/categories/${before.dueno[0][0]}`, { name: `Primera ${Date.now()}` });
  assert.deepEqual(await read(), before);
});

test("los platos de un pedido no cambian de lugar cuando la cocina marca uno", opts, async () => {
  const { categories } = await mine("GET", "/menu/categories");
  const variants = categories.flatMap((c) => c.items).filter((i) => /de orden/.test(i.name)).flatMap((i) => i.variants).slice(0, 3);
  const { order } = await mine("POST", "/orders", { type: "TAKEOUT", customerName: `Orden ${Date.now()}`, items: variants.map((v) => ({ variantId: v.id, quantity: 1 })) });
  const read = async () => ids((await mine("GET", "/orders")).orders.find((o) => o.id === order.id).items);
  const before = await read();
  await mine("PUT", `/kitchen/items/${before[0]}/status`, { status: "READY" });
  assert.deepEqual(await read(), before);
});
