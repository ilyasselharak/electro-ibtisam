"use server";

import { revalidatePath } from "next/cache";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { fetchAuthMutation } from "@/lib/convex";
import { assertStaff } from "@/lib/session";
import { orderStatusUpdateSchema } from "@/lib/validators/orders";
import { invalidate, TAGS } from "@/server/cache";
import { ok, toActionError, UserFacingError, type ActionResult } from "./result";

export async function updateOrderStatus(input: { orderId: string; status: string; message?: string }): Promise<ActionResult> {
  try {
    await assertStaff();
    const data = orderStatusUpdateSchema.parse(input);
    await fetchAuthMutation(api.orders.updateStatus, { orderId: data.orderId, status: data.status, message: data.message || undefined });
    invalidate(TAGS.catalog);
    revalidatePath(`/admin/orders/${data.orderId}`);
    revalidatePath("/admin/orders");
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "updateOrderStatus");
  }
}

export async function addOrderNote(orderId: string, message: string): Promise<ActionResult> {
  try {
    await assertStaff();
    await fetchAuthMutation(api.orders.addNote, { orderId, message });
    revalidatePath(`/admin/orders/${orderId}`);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "addOrderNote");
  }
}

export async function updateOrderCustomer(
  orderId: string,
  input: { fullName: string; phone: string; city: string; address: string; internalNote?: string },
): Promise<ActionResult> {
  try {
    await assertStaff();
    const { moroccanPhone } = await import("@/lib/validators/common");
    const phone = moroccanPhone.parse(input.phone);
    if (input.fullName.trim().length < 2 || input.address.trim().length < 4 || input.city.trim().length < 2) {
      throw new UserFacingError("Informations client invalides.");
    }
    await fetchAuthMutation(api.orders.updateCustomer, {
      orderId,
      fullName: input.fullName.trim(),
      phone,
      city: input.city.trim(),
      address: input.address.trim(),
      internalNote: input.internalNote?.trim() || undefined,
    });
    revalidatePath(`/admin/orders/${orderId}`);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "updateOrderCustomer");
  }
}

/** The buyer's bank transfer has been received: the order can be confirmed. */
export async function confirmOrderTransfer(orderId: string): Promise<ActionResult> {
  try {
    await assertStaff();
    await fetchAuthMutation(api.orders.confirmTransfer, { orderId });
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath("/admin/orders");
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "confirmOrderTransfer");
  }
}

/** Recipient's consent for the delivery photo and their thank-you words. */
export async function saveOrderAftercare(orderId: string, input: { photoConsent: boolean; thankYouNote: string }): Promise<ActionResult> {
  try {
    await assertStaff();
    if (typeof input.photoConsent !== "boolean" || input.thankYouNote.length > 500) throw new UserFacingError("Données invalides.");
    await fetchAuthMutation(api.orders.setAftercare, { orderId, photoConsent: input.photoConsent, thankYouNote: input.thankYouNote.trim() || undefined });
    revalidatePath(`/admin/orders/${orderId}`);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "saveOrderAftercare");
  }
}

/** Short-lived Convex storage URL: the browser posts the photo straight to it. */
export async function deliveryPhotoUploadUrl(orderId: string): Promise<ActionResult<{ url: string }>> {
  try {
    await assertStaff();
    const url = await fetchAuthMutation(api.orders.photoUploadUrl, { orderId });
    return ok({ url });
  } catch (err) {
    return toActionError(err, "deliveryPhotoUploadUrl");
  }
}

export async function attachDeliveryPhoto(orderId: string, storageId: string): Promise<ActionResult> {
  try {
    await assertStaff();
    if (!/^[a-z0-9]{20,64}$/i.test(storageId)) throw new UserFacingError("Photo invalide.");
    await fetchAuthMutation(api.orders.setDeliveryPhoto, { orderId, storageId: storageId as Id<"_storage"> });
    revalidatePath(`/admin/orders/${orderId}`);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "attachDeliveryPhoto");
  }
}

export async function deleteDeliveryPhoto(orderId: string): Promise<ActionResult> {
  try {
    await assertStaff();
    await fetchAuthMutation(api.orders.removeDeliveryPhoto, { orderId });
    revalidatePath(`/admin/orders/${orderId}`);
    return ok(undefined);
  } catch (err) {
    return toActionError(err, "deleteDeliveryPhoto");
  }
}
