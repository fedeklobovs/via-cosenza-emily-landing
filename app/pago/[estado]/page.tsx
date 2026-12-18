"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { buildPedidoMessage, openWhatsApp, type OrderSummary } from "@/lib/whatsapp"
import { trackOrder } from "@/lib/tracking"

const COPY = {
  exito: {
    titulo: "¡Pago aprobado!",
    detalle: "Ya confirmamos tu pago. Te llevamos a WhatsApp para coordinar la entrega.",
    color: "text-[#5E7361]",
  },
  pendiente: {
    titulo: "Pago en proceso",
    detalle: "Tu pago quedó pendiente de acreditación. Te llevamos a WhatsApp para coordinar igual.",
    color: "text-[#D99A1E]",
  },
  rechazado: {
    titulo: "No pudimos procesar el pago",
    detalle: "El pago fue rechazado. Podés volver a intentar o elegir transferencia bancaria.",
    color: "text-red-600",
  },
} as const

export default function PagoEstadoPage() {
  const params = useParams<{ estado: string }>()
  const searchParams = useSearchParams()
  const [order, setOrder] = useState<OrderSummary | null>(null)
  const [redirected, setRedirected] = useState(false)
  const [tracked, setTracked] = useState(false)

  const estado = (params.estado in COPY ? params.estado : "rechazado") as keyof typeof COPY
  const paymentId = searchParams.get("payment_id") ?? searchParams.get("collection_id") ?? undefined

  useEffect(() => {
    const encoded = searchParams.get("o")
    if (encoded) {
      try {
        const binary = atob(encoded)
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
        const json = new TextDecoder().decode(bytes)
        setOrder(JSON.parse(json))
        return
      } catch {
        // si falla la decodificación, probamos con sessionStorage
      }
    }
    const raw = sessionStorage.getItem("pendingOrder")
    if (raw) setOrder(JSON.parse(raw))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (order && !tracked) {
      trackOrder(order, {
        metodoPago: "Mercado Pago",
        estadoPago: estado === "exito" ? "Aprobado" : estado === "pendiente" ? "Pendiente" : "Rechazado",
        pagoId: paymentId,
      })
      setTracked(true)
    }
  }, [order, tracked, estado, paymentId])

  const continuarWhatsApp = () => {
    if (!order) return
    const message = buildPedidoMessage(order, {
      metodoPago: "Mercado Pago",
      pagoId: paymentId,
      pagoEstado: estado === "exito" ? "aprobado" : estado === "pendiente" ? "pendiente" : "rechazado",
    })
    openWhatsApp(message)
    setRedirected(true)
  }

  useEffect(() => {
    if ((estado === "exito" || estado === "pendiente") && order && !redirected) {
      const t = setTimeout(continuarWhatsApp, 1500)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado, order])

  const copy = COPY[estado]

  return (
    <div className="min-h-screen bg-[#F2F1EF] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-[#5E7361]">
        <CardContent className="p-8 text-center">
          <h1 className={`text-2xl font-heading font-bold mb-3 ${copy.color}`}>{copy.titulo}</h1>
          <p className="text-[#21362C] font-body text-sm mb-6 leading-relaxed">{copy.detalle}</p>

          {!order && (
            <p className="text-[#21362C]/70 font-body text-xs mb-6">
              No encontramos los datos de tu pedido en este navegador. Si ya pagaste, escribinos directamente por
              WhatsApp.
            </p>
          )}

          {estado !== "rechazado" ? (
            <Button
              onClick={continuarWhatsApp}
              className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6"
            >
              Continuar a WhatsApp
            </Button>
          ) : (
            <a href="/">
              <Button className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6">
                Volver al catálogo
              </Button>
            </a>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
