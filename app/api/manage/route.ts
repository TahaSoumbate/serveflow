import { staff } from "@/lib/access";
import { manage, rights } from "@/lib/manage";
import { mkdir, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
export async function POST(req: Request) {
  const actor = await staff();
  if (!actor || req.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return new Response(null, { status: 403 });
  try {
    const form = await req.formData(),
      file = form.get("file");
    form.delete("file");
    const data = Object.fromEntries(form) as Record<string, string>;
    if (
      !Object.hasOwn(rights, data.action) ||
      (!actor.can(rights[data.action]) &&
        !(data.action === "status" && actor.can("kitchen")))
    )
      return new Response(null, { status: 403 });
    if (file instanceof File && file.size) {
      if (
        file.size > 3000000 ||
        !["settings", "product"].includes(data.action) ||
        !actor.can(data.action === "settings" ? "settings" : "menu")
      )
        throw Error();
      const bytes = Buffer.from(await file.arrayBuffer());
      const ext =
        bytes.readUInt16BE(0) === 0xffd8
          ? "jpg"
          : bytes.readUInt32BE(0) === 0x89504e47
            ? "png"
            : bytes.toString("ascii", 8, 12) === "WEBP"
              ? "webp"
              : null;
      if (!ext) throw Error();
      const safe = await sharp(bytes, { limitInputPixels: 20000000 })
        .rotate()
        .resize({
          width: 1600,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer();
      const key = randomUUID() + ".webp";
      await mkdir("storage", { recursive: true });
      await writeFile("storage/" + key, safe);
      data[data.action === "settings" ? "logo" : "image"] = "/uploads/" + key;
    }
    await manage(actor, data.action, data);
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      {
        error:
          "Unable to save. Check permissions, fields, linked records and current status.",
      },
      { status: 422 },
    );
  }
}
