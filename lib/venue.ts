import type { BusinessSettings } from "@prisma/client";
import { z } from "zod";

export const visitFields = {
  street: "Street address",
  whatsapp: "WhatsApp with country code (+…)",
  latitude: "Latitude",
  longitude: "Longitude",
  parking: "Parking information",
  access: "Accessibility information",
  instagram: "Instagram handle",
  facebook: "Facebook handle",
};
const optionalText = z.string().trim().max(240).default("");
const handle = z
  .string()
  .trim()
  .regex(/^[\w.]{0,60}$/)
  .default("");
const coordinate = (max: number) =>
  z
    .string()
    .trim()
    .refine(
      (x) => !x || (/^-?\d+(\.\d+)?$/.test(x) && Math.abs(Number(x)) <= max),
    )
    .default("");
export const visitSchema = z
  .object({
    street: optionalText,
    parking: optionalText,
    access: optionalText,
    instagram: handle,
    facebook: handle,
    whatsapp: z
      .string()
      .trim()
      .regex(/^(?:\+[1-9]\d{7,14})?$/)
      .default(""),
    latitude: coordinate(90),
    longitude: coordinate(180),
    verified: z.boolean().default(false),
    hoursVerified: z.boolean().default(false),
  })
  .refine((v) => Boolean(v.latitude) === Boolean(v.longitude));
export function readVisit(value: unknown) {
  return visitSchema.safeParse(value).data ?? visitSchema.parse({});
}
export function venue(
  s: Pick<
    BusinessSettings,
    "visit" | "address" | "phone" | "email" | "hours" | "reservations"
  >,
) {
  const config = readVisit(s.visit);
  const v = config.verified ? config : readVisit(null);
  const point =
    v.latitude && v.longitude ? [v.latitude, v.longitude].join(",") : "";
  const address = [v.street, s.address].filter(Boolean).join(", ");
  const destination = point || (v.street ? address : "");
  const maps = "https://www.google.com/maps/";
  const contact = [
    ...(v.verified && /^\+?[\d ()-]{7,25}$/.test(s.phone)
      ? [[s.phone, "tel:" + s.phone.replace(/[^+\d]/g, "")]]
      : []),
    ...(v.verified &&
    z.email().safeParse(s.email).success &&
    !/@example\.com$/i.test(s.email)
      ? [[s.email, "mailto:" + s.email]]
      : []),
    ...(v.whatsapp
      ? [["WhatsApp", "https://wa.me/" + v.whatsapp.slice(1)]]
      : []),
  ];
  const socials = [
    ...(v.instagram
      ? [["Instagram", "https://www.instagram.com/" + v.instagram + "/"]]
      : []),
    ...(v.facebook
      ? [["Facebook", "https://www.facebook.com/" + v.facebook]]
      : []),
  ];
  const { open, close } = s.hours as { open: string; close: string };
  return {
    city: s.address,
    address,
    street: v.street,
    point,
    parking: v.parking,
    access: v.access,
    contact,
    socials,
    hoursVerified: config.hoursVerified,
    hours: open + " – " + close,
    reservations: s.reservations,
    query: destination || address,
    directions: !!destination,
    href:
      maps +
      (destination ? "dir/?api=1&destination=" : "search/?api=1&query=") +
      encodeURIComponent(destination || address),
  };
}
export type Venue = ReturnType<typeof venue>;
