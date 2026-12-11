"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ShoppingCart, Plus, Minus, MapPin, Clock } from "lucide-react"
import Image from "next/image"
import { BANK_TRANSFER, INSTAGRAM_URL, TUCAN_URL, WHATSAPP_DISPLAY, WHATSAPP_NUMBER } from "@/lib/constants"
import { buildPedidoMessage, openWhatsApp, type OrderSummary } from "@/lib/whatsapp"

type Category = "Edición de Fiestas"

interface Product {
  id: number
  nombre: string
  categoria: Category
  descripcion: string
  precio: number
  porciones?: string
  imagen: string
}

const products: Product[] = [
  {
    id: 1,
    nombre: "Caja de tabletas",
    categoria: "Edición de Fiestas",
    descripcion:
      "Tableta de chocolate con leche, decorada a mano con diseños navideños: Grinch, bastón de caramelo y pino dorado.",
    precio: 45000,
    imagen: "/products/caja-tabletas.jpg",
  },
  {
    id: 2,
    nombre: "Caja de alfajores",
    categoria: "Edición de Fiestas",
    descripcion:
      "Alfajores bañados en chocolate con leche, con relieves navideños: bochas, pino y copo de nieve.",
    precio: 29500,
    imagen: "/products/caja-alfajores.jpg",
  },
  {
    id: 3,
    nombre: "Caja Grajeas - almendras bañadas",
    categoria: "Edición de Fiestas",
    descripcion: "Almendras bañadas en chocolate blanco, con un toque crocante y color verde navideño.",
    precio: 20000,
    imagen: "/products/caja-grajeas.jpg",
  },
  {
    id: 4,
    nombre: "Caja Pochoclos bañados",
    categoria: "Edición de Fiestas",
    descripcion: "Pochoclos bañados en chocolate, con una capa crocante color rojo navideño.",
    precio: 9000,
    imagen: "/products/caja-pochoclos.jpg",
  },
]

function getUpcomingPickupDays(count = 4) {
  const days: { label: string; iso: string }[] = []
  const today = new Date()

  for (let i = 1; days.length < count && i < 21; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() + i)
    const dayOfWeek = date.getDay() // 0 = domingo ... 6 = sábado

    // Martes a viernes
    if (dayOfWeek >= 2 && dayOfWeek <= 5) {
      const label = date.toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
      days.push({
        label: label.charAt(0).toUpperCase() + label.slice(1),
        iso: date.toISOString().slice(0, 10),
      })
    }
  }

  return days
}

export default function ViaCosenzaLandingPage() {
  const [cart, setCart] = useState<Map<number, number>>(new Map())
  const [showCart, setShowCart] = useState(false)
  const [showPickupModal, setShowPickupModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentView, setPaymentView] = useState<"choose" | "transfer">("choose")
  const [selectedDay, setSelectedDay] = useState<{ label: string; iso: string } | null>(null)
  const [mpLoading, setMpLoading] = useState(false)
  const [mpError, setMpError] = useState<string | null>(null)
  const pickupDays = getUpcomingPickupDays()

  const addToCart = (productId: number) => {
    setCart((prev) => {
      const newCart = new Map(prev)
      newCart.set(productId, (newCart.get(productId) || 0) + 1)
      return newCart
    })

    const product = products.find((p) => p.id === productId)
    if (product && typeof window !== "undefined" && (window as any).fbq) {
      ;(window as any).fbq("track", "AddToCart", {
        content_name: product.nombre,
        content_category: product.categoria,
        content_ids: [productId],
        content_type: "product",
        value: product.precio,
        currency: "ARS",
      })
    }
  }

  const removeFromCart = (productId: number) => {
    setCart((prev) => {
      const newCart = new Map(prev)
      const currentQty = newCart.get(productId) || 0
      if (currentQty <= 1) {
        newCart.delete(productId)
      } else {
        newCart.set(productId, currentQty - 1)
      }
      return newCart
    })
  }

  const getTotalItems = () => Array.from(cart.values()).reduce((sum, qty) => sum + qty, 0)

  const getTotalPrice = () => {
    let total = 0
    cart.forEach((qty, productId) => {
      const product = products.find((p) => p.id === productId)
      if (product) total += product.precio * qty
    })
    return total
  }

  const openPickupModal = () => {
    if (typeof window !== "undefined" && (window as any).fbq) {
      const cartItems = Array.from(cart.entries())
        .map(([id, qty]) => {
          const product = products.find((p) => p.id === id)
          return product ? { id, quantity: qty, name: product.nombre, price: product.precio } : null
        })
        .filter(Boolean)

      ;(window as any).fbq("track", "InitiateCheckout", {
        content_ids: cartItems.map((item: any) => item.id),
        contents: cartItems,
        num_items: getTotalItems(),
        value: getTotalPrice(),
        currency: "ARS",
      })
    }
    setShowPickupModal(true)
  }

  const buildOrder = (day: { label: string; iso: string }): OrderSummary => {
    const items = Array.from(cart.entries())
      .map(([productId, qty]) => {
        const product = products.find((p) => p.id === productId)
        return product ? { nombre: product.nombre, cantidad: qty, precio: product.precio } : null
      })
      .filter((item): item is { nombre: string; cantidad: number; precio: number } => item !== null)

    return { items, total: getTotalPrice(), dayLabel: day.label }
  }

  const selectPickupDay = (day: { label: string; iso: string }) => {
    setSelectedDay(day)
    setShowPickupModal(false)
    setPaymentView("choose")
    setMpError(null)
    setShowPaymentModal(true)
  }

  const closePaymentModal = () => {
    setShowPaymentModal(false)
    setPaymentView("choose")
    setMpError(null)
  }

  const handleMercadoPago = async () => {
    if (!selectedDay) return
    setMpLoading(true)
    setMpError(null)

    const order = buildOrder(selectedDay)
    sessionStorage.setItem("pendingOrder", JSON.stringify(order))

    try {
      const res = await fetch("/api/mercadopago/preference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: order.items.map((item) => ({
            title: item.nombre,
            quantity: item.cantidad,
            unit_price: item.precio,
          })),
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.initPoint) {
        throw new Error(data.error || "No pudimos iniciar el pago")
      }

      window.location.href = data.initPoint
    } catch {
      setMpError("No pudimos conectar con Mercado Pago. Probá de nuevo o elegí transferencia bancaria.")
      setMpLoading(false)
    }
  }

  const handleTransferContinue = () => {
    if (!selectedDay) return
    const order = buildOrder(selectedDay)
    const message = buildPedidoMessage(order, { metodoPago: "Transferencia bancaria" })
    openWhatsApp(message)
    closePaymentModal()
  }

  return (
    <div className="min-h-screen bg-[#F2F1EF]">
      {/* Header */}
      <header className="bg-[#5E7361] py-6">
        <div className="container mx-auto px-4 flex flex-col items-center">
          <span className="font-heading italic text-3xl md:text-4xl text-[#D99A1E] leading-none">Vía Cosenza</span>
          <span className="font-body text-xs md:text-sm tracking-[0.2em] uppercase text-[#F2F1EF]/90 mt-1 flex items-center gap-1.5">
            <Image src="/icon-leaf-cream.png" alt="" width={14} height={15} className="opacity-90" />
            by Emily Amandio
          </span>
        </div>
      </header>

      {/* Banner: otros locales */}
      <div className="bg-[#21362C] py-3">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
          <p className="font-body text-sm text-[#F2F1EF]">Para pedir o retirar en un local de Vía Cosenza, pedí desde acá</p>
          <a
            href={TUCAN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-body text-sm font-bold text-[#D99A1E] underline underline-offset-2 hover:text-[#D99A1E]/80"
          >
            Ver locales y pedir
          </a>
        </div>
      </div>

      {/* Hero */}
      <div className="container mx-auto px-4 py-12 md:py-16 max-w-6xl">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="relative h-72 md:h-[26rem] w-full overflow-hidden rounded-xl">
            <Image src="/hero-box.jpg" alt="Vía Cosenza by Emily Amandio" fill className="object-cover" priority />
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-[#5E7361] uppercase tracking-wide mb-4">
              Edición de Fiestas
            </h1>
            <p className="text-[#21362C] font-body leading-relaxed text-lg mb-6">
              Una colaboración dulce entre Vía Cosenza y Emily Amandio para celebrar la Navidad: chocolates,
              alfajores y grajeas hechos con cariño, para compartir en familia. 🎄
            </p>
            <p className="text-[#5E7361] font-body text-sm uppercase tracking-wide font-bold">
              Retiro coordinado por WhatsApp en Belgrano, CABA
            </p>
          </div>
        </div>
      </div>

      {/* Catálogo */}
      <div className="container mx-auto px-4 pb-16 max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {products.map((product) => {
            const quantity = cart.get(product.id) || 0
            return (
              <Card
                key={product.id}
                className="overflow-hidden border-[#5E7361]/20 hover:shadow-lg transition-shadow flex flex-col"
              >
                <div className="relative h-56 w-full overflow-hidden bg-[#D9D8D6]">
                  <Image
                    src={product.imagen || "/placeholder.svg"}
                    alt={product.nombre}
                    fill
                    className="object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <CardContent className="p-6 flex flex-col flex-grow">
                  <div className="flex-grow">
                    <h3 className="text-base font-heading font-bold text-[#5E7361] uppercase tracking-wide mb-2 leading-tight">
                      {product.nombre}
                    </h3>
                    <p className="text-sm text-[#21362C] font-body mb-2 leading-relaxed">{product.descripcion}</p>
                    <span className="text-xl font-heading font-bold text-[#5E7361] uppercase block mt-3">
                      ${product.precio.toLocaleString("es-AR")}
                    </span>
                  </div>
                  <div className="mt-6">
                    {quantity === 0 ? (
                      <Button
                        onClick={() => addToCart(product.id)}
                        className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 uppercase font-heading font-bold"
                      >
                        Agregar
                      </Button>
                    ) : (
                      <div className="space-y-2">
                        <Button
                          disabled
                          className="w-full bg-white text-[#5E7361] border-2 border-[#5E7361] uppercase font-heading font-bold cursor-default hover:bg-white"
                        >
                          Agregado
                        </Button>
                        <div className="flex items-center justify-center gap-3">
                          <Button
                            onClick={() => removeFromCart(product.id)}
                            size="icon"
                            variant="outline"
                            className="border-[#5E7361] text-[#5E7361] hover:bg-[#5E7361]/10 h-9 w-9"
                          >
                            <Minus className="w-4 h-4" />
                          </Button>
                          <span className="text-lg font-heading font-bold text-[#5E7361] min-w-[2rem] text-center">
                            {quantity}
                          </span>
                          <Button
                            onClick={() => addToCart(product.id)}
                            size="icon"
                            className="bg-[#5E7361] text-white hover:bg-[#5E7361]/90 h-9 w-9"
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Floating Cart Button */}
      {getTotalItems() > 0 && (
        <div className="fixed bottom-6 right-6 z-50">
          <Button
            onClick={() => setShowCart(!showCart)}
            className="bg-[#5E7361] text-white hover:bg-[#5E7361]/90 rounded-full h-16 w-16 shadow-2xl relative"
          >
            <ShoppingCart className="w-6 h-6" />
            <span className="absolute -top-2 -right-2 bg-[#21362C] text-white text-xs font-bold rounded-full h-7 w-7 flex items-center justify-center">
              {getTotalItems()}
            </span>
          </Button>
        </div>
      )}

      {/* Cart Summary Popup */}
      {showCart && getTotalItems() > 0 && (
        <div className="fixed bottom-24 right-6 z-50 w-80 max-w-[calc(100vw-3rem)]">
          <Card className="border-[#5E7361] shadow-2xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-heading font-bold text-[#5E7361] uppercase">Tu Pedido</h3>
                <Button onClick={() => setShowCart(false)} variant="ghost" size="sm" className="text-[#21362C]">
                  ✕
                </Button>
              </div>
              <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                {Array.from(cart.entries()).map(([productId, qty]) => {
                  const product = products.find((p) => p.id === productId)
                  if (!product) return null
                  return (
                    <div key={productId} className="flex justify-between items-start text-sm">
                      <div className="flex-1">
                        <p className="font-heading font-bold text-[#21362C] uppercase text-xs">{product.nombre}</p>
                        <p className="text-[#21362C]/70 font-body text-xs">
                          {qty} × ${product.precio.toLocaleString("es-AR")}
                        </p>
                      </div>
                      <p className="font-heading font-bold text-[#5E7361]">
                        ${(product.precio * qty).toLocaleString("es-AR")}
                      </p>
                    </div>
                  )
                })}
              </div>
              <div className="border-t border-[#5E7361]/20 pt-4 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-heading font-bold text-[#21362C] uppercase">Total:</span>
                  <span className="text-2xl font-heading font-bold text-[#5E7361]">
                    ${getTotalPrice().toLocaleString("es-AR")}
                  </span>
                </div>
              </div>
              <Button
                onClick={openPickupModal}
                className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 uppercase font-heading font-bold py-6"
              >
                Hacer el pedido
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal: selección de día de retiro (obligatorio) */}
      {showPickupModal && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-[#5E7361]">
            <CardContent className="p-6">
              <div className="flex justify-end mb-2">
                <Button
                  onClick={() => setShowPickupModal(false)}
                  variant="ghost"
                  size="sm"
                  className="text-[#21362C]"
                >
                  ✕
                </Button>
              </div>
              <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-2">
                ¿Qué día retirás?
              </h3>
              <div className="flex flex-col items-center gap-1 mb-6 text-[#21362C] font-body text-sm">
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> Punto de Retiro Belgrano, CABA
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" /> Martes a viernes de 17 a 20 hs
                </span>
              </div>
              <div className="space-y-3">
                {pickupDays.map((day) => (
                  <Button
                    key={day.iso}
                    onClick={() => selectPickupDay(day)}
                    className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6 capitalize"
                  >
                    {day.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal: método de pago */}
      {showPaymentModal && selectedDay && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-[#5E7361]">
            <CardContent className="p-6">
              <div className="flex justify-end mb-2">
                <Button onClick={closePaymentModal} variant="ghost" size="sm" className="text-[#21362C]">
                  ✕
                </Button>
              </div>

              {paymentView === "choose" ? (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-2">¿Cómo pagás?</h3>
                  <p className="text-center text-sm text-[#21362C] font-body mb-6 capitalize">
                    Retirás el {selectedDay.label.toLowerCase()} en Belgrano, CABA
                  </p>
                  {mpError && <p className="text-red-600 text-sm text-center mb-4 font-body">{mpError}</p>}
                  <div className="space-y-3">
                    <Button
                      onClick={handleMercadoPago}
                      disabled={mpLoading}
                      className="w-full bg-[#009EE3] text-white hover:bg-[#009EE3]/90 font-heading font-bold py-6"
                    >
                      {mpLoading ? "Conectando con Mercado Pago..." : "Pagar con Mercado Pago"}
                    </Button>
                    <Button
                      onClick={() => setPaymentView("transfer")}
                      disabled={mpLoading}
                      className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6"
                    >
                      Transferencia bancaria
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-4">
                    Transferencia bancaria
                  </h3>
                  <div className="bg-[#F2F1EF] rounded-lg p-4 mb-4 font-body text-sm text-[#21362C] space-y-1">
                    <p>
                      <span className="font-bold">Alias:</span> {BANK_TRANSFER.alias}
                    </p>
                    <p>
                      <span className="font-bold">Titular:</span> {BANK_TRANSFER.titular}
                    </p>
                  </div>
                  <p className="text-sm text-[#21362C] font-body mb-6">
                    Hacé la transferencia por ${getTotalPrice().toLocaleString("es-AR")} y adjuntá el comprobante en
                    el chat de WhatsApp que se abre a continuación.
                  </p>
                  <div className="space-y-3">
                    <Button
                      onClick={handleTransferContinue}
                      className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6"
                    >
                      Continuar a WhatsApp
                    </Button>
                    <Button
                      onClick={() => setPaymentView("choose")}
                      variant="outline"
                      className="w-full border-[#5E7361] text-[#5E7361] hover:bg-[#5E7361]/10 font-heading font-bold"
                    >
                      Volver
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <footer className="bg-[#21362C] text-white py-12 mt-4">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <span className="font-heading italic text-2xl text-[#D99A1E]">Vía Cosenza</span>
            <span className="flex items-center justify-center gap-1.5 font-body text-xs tracking-[0.2em] uppercase text-white/80 mb-6">
              <Image src="/icon-leaf-cream.png" alt="" width={14} height={15} className="opacity-90" />
              by Emily Amandio
            </span>
            <p className="text-white/90 font-body text-sm mb-8">
              Instagram:{" "}
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:underline">
                @viacosenza
              </a>
            </p>
            <div className="font-body text-sm space-y-2">
              <h4 className="font-heading font-bold uppercase mb-1 text-base">Punto de Retiro Belgrano (CABA)</h4>
              <p>Martes a viernes de 17 a 20 hs</p>
              <p>
                Coordiná tu retiro por WhatsApp:{" "}
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} className="hover:underline">
                  {WHATSAPP_DISPLAY}
                </a>
              </p>
              <p className="pt-4 text-white/70">
                ¿Sos de otro barrio?{" "}
                <a href={TUCAN_URL} target="_blank" rel="noopener noreferrer" className="hover:underline text-[#D99A1E]">
                  Pedí en tu local de Vía Cosenza
                </a>
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
