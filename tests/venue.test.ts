import test from "node:test";
import assert from "node:assert/strict";
import { venue, visitSchema } from "../lib/venue";
const demo = {
  address: "Casablanca, Morocco",
  email: "hello@example.com",
  phone: "+15550101111",
  hours: { open: "11:00", close: "21:00" },
  reservations: true,
  visit: { street: "Test street", whatsapp: "+15550101111", instagram: "test" },
};
test("unverified details stay private", () => {
  const v = venue(demo);
  assert.deepEqual(v.contact, []);
  assert.deepEqual(v.socials, []);
  assert.equal(v.directions, false);
  assert.equal(v.hoursVerified, false);
  assert.equal(v.address, demo.address);
});
test("verified contacts and coordinates use the correct links", () => {
  const visit = {
    ...demo.visit,
    verified: true,
    latitude: "10",
    longitude: "20",
  };
  const v = venue({ ...demo, visit });
  assert.deepEqual(
    v.contact.map((x) => x[1]),
    ["tel:+15550101111", "https://wa.me/15550101111"],
  );
  assert.match(v.href, /destination=10%2C20/);
  assert.equal(
    venue({ ...demo, email: "test@salon.test", visit }).contact[1][1],
    "mailto:test@salon.test",
  );
  assert.equal(v.socials[0][1], "https://www.instagram.com/test/");
  assert.equal(v.hoursVerified, false);
});
test("reject incomplete coordinates and invalid handles", () => {
  for (const input of [
    { latitude: "4" },
    { latitude: "99", longitude: "-2" },
    { instagram: "https://other.test" },
  ])
    assert.equal(visitSchema.safeParse(input).success, false);
});
