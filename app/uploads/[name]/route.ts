import { readFile } from "node:fs/promises";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name)) {
    try {
      return new Response(new Uint8Array(await readFile("storage/" + name)), {
        headers: {
          "Content-Type": "image/" + name.split(".")[1].replace("jpg", "jpeg"),
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'",
        },
      });
    } catch {}
  }
  return new Response(null, { status: 404 });
}
