import { WHATSAPP_NUMBER } from "@/lib/constants"

export interface OrderItem {
  nombre: string
  cantidad: number
  precio: number
}

export interface OrderSummary {
  items: OrderItem[]
  total: number
  dayLabel: string
}

type MetodoPago = "Mercado Pago" | "Transferencia bancaria"
type PagoEstado = "aprobado" | "pendiente" | "rechazado"

export function buildPedidoMessage(
  order: OrderSummary,
  opts: { metodoPago: MetodoPago; pagoId?: string; pagoEstado?: PagoEstado },
) {
  let message = "Hola! Quiero hacer un pedido de la Edición de Fiestas Vía Cosenza x Emily Amandio:\n\n"

  order.items.forEach((item) => {
    message += `${item.nombre} x${item.cantidad} - $${(item.precio * item.cantidad).toLocaleString("es-AR")}\n`
  })

  message += `\n*Total: $${order.total.toLocaleString("es-AR")}*\n\n`
  message += `Retiro: Punto de Retiro Belgrano (CABA)\n`
  message += `Día de retiro: ${order.dayLabel}\n`
  message += `Horario: Martes a viernes de 17 a 20 hs\n\n`
  message += `Método de pago: ${opts.metodoPago}\n`

  if (opts.metodoPago === "Mercado Pago") {
    if (opts.pagoEstado === "pendiente") {
      message += `El pago quedó pendiente de acreditación (ID Mercado Pago: ${opts.pagoId ?? "-"}).\n\n`
      message += `¿Podemos coordinar la entrega mientras se acredita?`
    } else {
      message += `Pago confirmado ✅ (ID Mercado Pago: ${opts.pagoId ?? "-"})\n\n`
      message += `¿Podemos coordinar la entrega?`
    }
  } else {
    message += `Ya hice la transferencia, les adjunto el comprobante en este chat.\n\n`
    message += `¿Podemos coordinar el pago y la entrega?`
  }

  return message
}

export function openWhatsApp(message: string) {
  const encodedMessage = encodeURIComponent(message)
  const isIOS = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent)
  const whatsappUrl = isIOS
    ? `whatsapp://send?phone=${WHATSAPP_NUMBER}&text=${encodedMessage}`
    : `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`

  if (isIOS) {
    window.location.href = whatsappUrl
  } else {
    window.open(whatsappUrl, "_blank", "noopener,noreferrer")
  }
}
