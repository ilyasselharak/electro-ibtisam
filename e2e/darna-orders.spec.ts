import { expect, test } from "@playwright/test";
import type { Doc, Id } from "../convex/_generated/dataModel";
import { toDarnaOrder } from "../convex/darnaOrders";

// Pure-function test of the order sent to Electro Darna (no browser, no network).
const order: Doc<"orders"> = {
  _id: "order1" as Id<"orders">,
  _creationTime: 1798250000000,
  number: "EI261226-AB12",
  status: "PENDING",
  kind: "SELF",
  paymentMethod: "CASH_ON_DELIVERY",
  paymentStatus: "UNPAID",
  fullName: "Client Test",
  phone: "0600000000",
  city: "Casablanca",
  address: "1 rue du Test",
  subtotal: 398050,
  shippingFee: 4000,
  total: 402050,
  items: [{ name: "Mini four", sku: "MF-1", unitPrice: 199025, quantity: 2, lineTotal: 398050 }],
  accessToken: "secret-access",
  trackToken: "secret-track",
  updatedAt: 1798250000000,
};

test("amounts are sent in DH and fields the order lacks are left out", () => {
  expect(toDarnaOrder(order)).toStrictEqual({
    number: "EI261226-AB12",
    createdAt: 1798250000000,
    customer: { name: "Client Test", phone: "0600000000", city: "Casablanca", address: "1 rue du Test" },
    items: [{ name: "Mini four", sku: "MF-1", quantity: 2, unitPrice: 1990.25, lineTotal: 3980.5 }],
    subtotal: 3980.5,
    discount: 0,
    deliveryFee: 40,
    total: 4020.5,
    paymentMethod: "cod",
  });
});

test("a delivery fee still to confirm is said in the note", () => {
  expect(toDarnaOrder({ ...order, feeToConfirm: true }).customer.note).toBe("Frais de livraison à confirmer avec le client.");
});

test("email and customer note are sent when present", () => {
  const { customer } = toDarnaOrder({ ...order, email: "client@example.com", customerNote: "Appeler avant" });
  expect(customer).toMatchObject({ email: "client@example.com", note: "Appeler avant" });
});

test("gift paid by transfer: the recipient is the customer and the card message is in the note", () => {
  const body = toDarnaOrder({
    ...order,
    kind: "GIFT",
    paymentMethod: "BANK_TRANSFER",
    customerNote: "Livrer le matin",
    buyer: { name: "Acheteur Test", phone: "+33600000000", country: "France" },
    gift: { message: "Bonne fête maman", messageLang: "fr", hidePrices: true },
  });
  expect(body.paymentMethod).toBe("bank_transfer");
  expect(body.customer.name).toBe("Client Test");
  expect(body.customer.note).toBe("CADEAU offert par Acheteur Test, +33600000000.\nLivrer le matin\nMessage de la carte cadeau : Bonne fête maman");
});
