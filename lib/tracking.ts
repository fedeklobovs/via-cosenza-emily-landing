import type { OrderSummary } from "@/lib/whatsapp"

type MetodoPago = "Mercado Pago" | "Transferencia bancaria"

export function trackOrder(
  order: OrderSummary,
  opts: { metodoPago: MetodoPago; estadoPago: string; pagoId?: string },
) {
  try {
    fetch("/api/track-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order, ...opts }),
      keepalive: true,
    }).catch(() => {})
  } catch {
    // El tracking nunca debe bloquear el flujo de compra.
  }
}
