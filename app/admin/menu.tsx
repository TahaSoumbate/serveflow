import { db } from "@/lib/db";
import { Edit, Search } from "./components";
import { Field, Flag } from "./fields";
export async function Menu({
  businessId,
  tab,
}: {
  businessId: string;
  tab?: string;
}) {
  const categories = await db.category.findMany({ where: { businessId } });
  const products = await db.product.findMany({
    where: { businessId },
    include: { productImageRows: true, productOptionRows: true },
    orderBy: { name: "asc" },
  });
  function form(p?: (typeof products)[number]) {
    return (
      <Edit action="product" id={p?.id}>
        <Field name="name" value={p?.name} />
        <Field name="slug" value={p?.slug} />
        <Field name="description" type="area" value={p?.description} />
        <label>
          Category
          <select name="categoryId" defaultValue={p?.categoryId}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <Field name="price" value={p?.price.toString()} />
        <Field name="minutes" value={p?.minutes || 15} />
        <Field name="image" value={p?.productImageRows[0]?.url} />
        <Field
          name="file"
          type="file"
          label="Upload JPG, PNG or WebP · 3 MB max"
        />
        <Field
          name="options"
          type="area"
          label="One per line · Option|Large|10 or Extra|Sauce|5"
          value={p?.productOptionRows
            .map((o) => [o.kind, o.name, o.price].join("|"))
            .join("\n")}
        />
        <Flag name="available" on={p?.available ?? true} />
        <Flag name="published" on={!!p?.published} />
        <Flag name="featured" on={!!p?.featured} />
      </Edit>
    );
  }
  return (
    <>
      <nav>
        <a href="/admin/menu/products">Products</a> ·{" "}
        <a href="/admin/menu/categories">Categories</a>
      </nav>
      {tab === "categories" ? (
        <>
          <Edit action="category" label="Create category">
            <Field name="name" />
          </Edit>
          {categories.map((c) => (
            <Edit key={c.id} action="category" id={c.id}>
              <Field name="name" value={c.name} />
            </Edit>
          ))}
        </>
      ) : (
        <>
          <details>
            <summary>+ New product</summary>
            {form()}
          </details>
          <Search
            rows={products.map((p) => ({
              name: p.name + p.id,
              node: (
                <details key={p.id}>
                  <summary>
                    {p.name} · {p.price.toString()} ·{" "}
                    {p.published
                      ? p.available
                        ? "Available"
                        : "Sold out"
                      : "Draft"}
                  </summary>
                  {form(p)}
                  <Edit
                    action="remove"
                    id={p.id}
                    label="Delete unused product"
                  />
                </details>
              ),
            }))}
          />
        </>
      )}
    </>
  );
}
