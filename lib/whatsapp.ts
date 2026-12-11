import {
  DELIVERY_HOURS,
  PICKUP_ADDRESS,
  PICKUP_HOURS,
  PICKUP_PHONE_DISPLAY,
  WHATSAPP_NUMBER,
} from "@/lib/constants"

export interface OrderItem {
  nombre: string
  cantidad: number
  precio: number
}

export interface OrderSummary {
  items: OrderItem[]
  subtotal: number
  deliveryFee: number
  total: number
  modo: "retiro" | "envio"
  dayLabel: string
  zona?: number
  direccion?: string
  telefono?: string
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

  message += "\n"
  if (order.deliveryFee > 0) {
    message += `Subtotal: $${order.subtotal.toLocaleString("es-AR")}\n`
    message += `Envío: $${order.deliveryFee.toLocaleString("es-AR")}\n`
  }
  message += `*Total: $${order.total.toLocaleString("es-AR")}*\n\n`

  if (order.modo === "retiro") {
    message += `Retiro: Punto de Retiro Belgrano (CABA)\n`
    message += `Dirección: ${PICKUP_ADDRESS}\n`
    message += `Día de retiro: ${order.dayLabel}\n`
    message += `Horario: ${PICKUP_HOURS}\n`
    message += `Al llegar, avisar por celular al ${PICKUP_PHONE_DISPLAY}\n\n`
  } else {
    message += `Envío a domicilio (Zona ${order.zona ?? "-"})\n`
    message += `Dirección: ${order.direccion ?? "-"}\n`
    message += `Teléfono: ${order.telefono ?? "-"}\n`
    message += `Día de entrega: ${order.dayLabel}\n`
    message += `Horario: ${DELIVERY_HOURS}\n\n`
  }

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
