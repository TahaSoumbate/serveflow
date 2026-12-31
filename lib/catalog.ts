import { db, business } from "./db";
export async function catalog() {
  const b = await business();
  const products = await db.product.findMany({
    where: { businessId: b.id, published: true },
    include: {
      category: true,
      productImageRows: true,
      productOptionRows: true,
    },
    orderBy: { createdAt: "asc" },
  });
  return products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    available: p.available,
    featured: p.featured,
    minutes: p.minutes,
    category: p.category.name,
    image: p.productImageRows[0]?.url,
    price: p.price.times(100).toNumber(),
    options: p.productOptionRows.map((o) => ({
      id: o.id,
      name: o.name,
      kind: o.kind,
      price: o.price.times(100).toNumber(),
    })),
  }));
}
export type Dish = Awaited<ReturnType<typeof catalog>>[number];
