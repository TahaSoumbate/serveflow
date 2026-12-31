import "dotenv/config";
import { db, business } from "../lib/db";
async function seed() {
  const businessId = (await business()).id;
  const rows: [string, string, string, number][] = [
    [
      "Ember roast chicken",
      "Mains",
      "Fire-roasted chicken, garden leaves and toasted sourdough with house sauce.",
      95,
    ],
    [
      "Market bowl",
      "Salads",
      "Crisp cabbage, soft greens and seasonal vegetables with lemon dressing.",
      55,
    ],
    [
      "Wood-fired garden pizza",
      "Mains",
      "Blistered crust, roasted vegetables, fresh herbs and melted mozzarella.",
      85,
    ],
    [
      "Basil farfalle",
      "Mains",
      "Bow-tie pasta with basil pesto and ripe tomatoes.",
      68,
    ],
    ["Café latte", "Drinks", "House espresso with silky steamed milk.", 28],
    [
      "Caramel brownie",
      "Dessert",
      "Warm chocolate brownie with vanilla ice cream and caramel.",
      48,
    ],
    [
      "Harvest salad",
      "Salads",
      "Roasted vegetables, red onion and greens in a citrus dressing.",
      62,
    ],
  ];
  await db.$transaction(async (t) => {
    for (const [i, [name, group, description, price]] of rows.entries()) {
      const category = await t.category.upsert({
        where: { businessId_name: { businessId, name: group } },
        create: { businessId, name: group },
        update: {},
      });
      const product = await t.product.create({
        data: {
          businessId,
          name,
          slug: name.toLowerCase().replace(/[^a-z]+/g, "-"),
          description,
          price,
          minutes: i === 4 ? 5 : 18,
          categoryId: category.id,
          published: true,
          featured: [2, 3, 4, 6].includes(i),
        },
      });
      const productId = product.id;
      await t.productImage.create({
        data: { businessId, productId, url: "/dish" + (i + 1) + ".jpg" },
      });
      await t.productOption.createMany({
        data: [
          { businessId, productId, name: "Large", price: 10, kind: "Option" },
          {
            businessId,
            productId,
            name: i < 4 || i === 6 ? "Extra sauce" : "Extra espresso",
            price: 5,
            kind: "Extra",
          },
        ],
      });
    }
    await t.restaurantTable.createMany({
      data: [2, 4, 4, 6, 8].map((capacity, i) => ({
        businessId,
        capacity,
        name: "Table " + (i + 1),
      })),
    });
  });
}
seed().finally(() => db.$disconnect());
