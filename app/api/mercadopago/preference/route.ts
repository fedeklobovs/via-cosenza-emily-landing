import { type NextRequest, NextResponse } from "next/server"

interface PreferenceItem {
  title: string
  quantity: number
  unit_price: number
}

export async function POST(request: NextRequest) {
  const accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!accessToken) {
    return NextResponse.json({ error: "Mercado Pago no está configurado todavía." }, { status: 500 })
  }

  const body = await request.json()
  const items = body?.items as PreferenceItem[] | undefined
  const order = body?.order

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "El carrito está vacío." }, { status: 400 })
  }

  const origin = request.headers.get("origin") ?? new URL(request.url).origin

  // Codificamos el pedido en la URL de retorno para no depender de que el navegador
  // conserve el sessionStorage durante el ida y vuelta a Mercado Pago (falla en algunos
  // navegadores/apps móviles y dejaba el pedido sin poder continuar a WhatsApp).
  const orderParam = order
    ? `?o=${encodeURIComponent(Buffer.from(JSON.stringify(order), "utf-8").toString("base64"))}`
    : ""

  const mpResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      items: items.map((item) => ({
        title: item.title,
        quantity: item.quantity,
        unit_price: item.unit_price,
        currency_id: "ARS",
      })),
      back_urls: {
        success: `${origin}/pago/exito${orderParam}`,
        pending: `${origin}/pago/pendiente${orderParam}`,
        failure: `${origin}/pago/rechazado${orderParam}`,
      },
      auto_return: "approved",
    }),
  })

  if (!mpResponse.ok) {
    const errText = await mpResponse.text()
    console.error("[mercadopago] error creando preferencia:", errText)
    return NextResponse.json({ error: "No pudimos conectar con Mercado Pago." }, { status: 502 })
  }

  const data = await mpResponse.json()
  return NextResponse.json({ initPoint: data.init_point })
}
