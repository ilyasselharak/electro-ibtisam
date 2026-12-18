"use client";

import { useEffect } from "react";
import { useCart } from "@/hooks/use-cart";

/** Puts the order in "À offrir" mode (gift guides). The visitor can still switch on the product page. */
export function SetGiftMode() {
  const setMode = useCart((s) => s.setMode);
  useEffect(() => setMode("gift"), [setMode]);
  return null;
}
