import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  const webhookUrl = process.env.SHEETS_WEBHOOK_URL
  console.log("[track-order] request recibida. webhookUrl configurado:", Boolean(webhookUrl))
  if (!webhookUrl) {
    console.error("[track-order] SHEETS_WEBHOOK_URL no está configurado")
    return NextResponse.json({ skipped: true })
  }

  const body = await request.json()
  const order = body?.order ?? {}
  const items = Array.isArray(order.items) ? order.items : []

  const productos = items.map((item: any) => `${item.nombre} x${item.cantidad}`).join("; ")

  const row = {
    fecha: new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }),
    productos,
    subtotal: order.subtotal ?? "",
    envio: order.deliveryFee ?? "",
    total: order.total ?? "",
    metodoEntrega: order.modo === "retiro" ? "Retiro" : "Envío a domicilio",
    puntoOZona: order.modo === "retiro" ? (order.puntoNombre ?? "") : `Zona ${order.zona ?? "-"}`,
    diaHorario: `${order.dayLabel ?? ""} (${order.hours ?? ""})`,
    direccion: order.direccion ?? "",
    telefono: order.telefono ?? "",
    metodoPago: body?.metodoPago ?? "",
    estadoPago: body?.estadoPago ?? "",
    idPago: body?.pagoId ?? "",
  }

  try {
    const webhookRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    })
    const webhookText = await webhookRes.text()
    console.log(
      "[track-order] respuesta del webhook. status:",
      webhookRes.status,
      "url final:",
      webhookRes.url,
      "body:",
      webhookText.slice(0, 300),
    )
  } catch (err) {
    console.error("[track-order] error enviando a Google Sheets", err)
  }

  return NextResponse.json({ ok: true })
}
