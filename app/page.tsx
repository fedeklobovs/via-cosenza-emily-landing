"use client"

import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ShoppingCart, Plus, Minus, MapPin, Clock, Truck, ChevronLeft, ChevronRight } from "lucide-react"
import Image from "next/image"
import {
  BANK_TRANSFER,
  DELIVERY_COST,
  DELIVERY_HOURS,
  DELIVERY_ZONES,
  INSTAGRAM_URL,
  PICKUP_POINTS,
  TUCAN_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
  type DeliveryZone,
  type PickupDay,
  type PickupPoint,
} from "@/lib/constants"
import { buildPedidoMessage, openWhatsApp, type OrderSummary } from "@/lib/whatsapp"
import { trackOrder } from "@/lib/tracking"

type Category = "Edición de Fiestas"

interface Product {
  id: number
  nombre: string
  categoria: Category
  descripcion: string
  precio: number
  porciones?: string
  imagenes: string[]
}

const products: Product[] = [
  {
    id: 1,
    nombre: "Degustación de Tabletas",
    categoria: "Edición de Fiestas",
    descripcion:
      "Incluye 3 unidades de tabletas de chocolate bañadas, decoradas con figuras de chocolate blanco coloreadas.\nSabores: crema de pistacho (Grinch), crema de almendras (Árbol de Navidad) y crema de yogur y frutilla (Bastón de azúcar).",
    precio: 45000,
    imagenes: ["/products/caja-tabletas.jpg", "/products/caja-tabletas-3.jpg"],
  },
  {
    id: 2,
    nombre: "Degustación de Alfajores",
    categoria: "Edición de Fiestas",
    descripcion:
      "Incluye seis unidades de alfajores, dos de cada sabor, decorados con figuras de chocolate blanco coloreadas.\nSabores: cacao, crema de chocolate y corazón de toffee / almendras, dulce de leche y corazón de frutos rojos / pistacho, crema de pistacho y corazón de cítricos.",
    precio: 29500,
    imagenes: ["/products/caja-alfajores.jpg", "/products/caja-alfajores-3.jpg"],
  },
  {
    id: 3,
    nombre: "Almendras Chocolatosas",
    categoria: "Edición de Fiestas",
    descripcion: "Almendras caramelizadas bañadas en chocolate blanco.",
    precio: 20000,
    porciones: "120 gr",
    imagenes: ["/products/caja-grajeas.jpg", "/products/caja-grajeas-2.jpg"],
  },
  {
    id: 4,
    nombre: "Pochocleras Chocolatosas",
    categoria: "Edición de Fiestas",
    descripcion: "Pochoclos caramelizados bañados en chocolate con leche y chocolate blanco de colores.",
    precio: 9000,
    imagenes: ["/products/caja-pochoclos.jpg", "/products/caja-pochoclos-2.jpg"],
  },
]

function ProductImages({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el || el.clientWidth === 0) return
    setActive(Math.round(el.scrollLeft / el.clientWidth))
  }

  const goTo = (index: number) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" })
  }

  return (
    <div className="group relative h-56 w-full overflow-hidden bg-[#D9D8D6]">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <div key={src} className="relative h-full w-full flex-none snap-center">
            <Image src={src} alt={`${alt} ${i + 1}`} fill className="object-cover" />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <>
          {active > 0 && (
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              aria-label="Imagen anterior"
              className="absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/15 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-black/30 group-hover:opacity-100 md:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {active < images.length - 1 && (
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              aria-label="Imagen siguiente"
              className="absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/15 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 hover:bg-black/30 group-hover:opacity-100 md:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ver imagen ${i + 1} de ${alt}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === active ? "w-4 bg-white" : "w-1.5 bg-white/60"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

type DeliveryMode = "retiro" | "envio"
type ModalStep =
  | "entrega"
  | "retiro-punto"
  | "retiro-dia"
  | "envio-zona"
  | "datos-contacto"
  | "pago-elegir"
  | "pago-transferencia"

export default function ViaCosenzaLandingPage() {
  const [cart, setCart] = useState<Map<number, number>>(new Map())
  const [showCart, setShowCart] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [modalStep, setModalStep] = useState<ModalStep>("entrega")
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode | null>(null)
  const [selectedPoint, setSelectedPoint] = useState<PickupPoint | null>(null)
  const [selectedDay, setSelectedDay] = useState<PickupDay | null>(null)
  const [selectedZone, setSelectedZone] = useState<DeliveryZone | null>(null)
  const [direccion, setDireccion] = useState("")
  const [telefono, setTelefono] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  const [mpLoading, setMpLoading] = useState(false)
  const [mpError, setMpError] = useState<string | null>(null)

  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" })
  const visiblePickupPoints = PICKUP_POINTS.map((point) => ({
    ...point,
    days: point.days.filter((day) => day.iso >= todayIso),
  })).filter((point) => point.days.length > 0)
  const visibleDeliveryZones = DELIVERY_ZONES.filter((zone) => zone.iso >= todayIso)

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

  const getSubtotal = () => {
    let total = 0
    cart.forEach((qty, productId) => {
      const product = products.find((p) => p.id === productId)
      if (product) total += product.precio * qty
    })
    return total
  }

  const getDeliveryFee = () => (deliveryMode === "envio" ? DELIVERY_COST : 0)
  const getGrandTotal = () => getSubtotal() + getDeliveryFee()

  const openEntregaModal = () => {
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
        value: getSubtotal(),
        currency: "ARS",
      })
    }
    setDeliveryMode(null)
    setSelectedPoint(null)
    setSelectedDay(null)
    setSelectedZone(null)
    setDireccion("")
    setTelefono("")
    setFormError(null)
    setMpError(null)
    setModalStep("entrega")
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setModalStep("entrega")
    setDeliveryMode(null)
    setSelectedPoint(null)
    setSelectedDay(null)
    setSelectedZone(null)
    setDireccion("")
    setTelefono("")
    setFormError(null)
    setMpError(null)
  }

  const chooseRetiro = () => {
    setDeliveryMode("retiro")
    setModalStep("retiro-punto")
  }

  const chooseEnvio = () => {
    setDeliveryMode("envio")
    setModalStep("envio-zona")
  }

  const selectPickupPoint = (point: PickupPoint) => {
    setSelectedPoint(point)
    setModalStep("retiro-dia")
  }

  const selectPickupDay = (day: PickupDay) => {
    setSelectedDay(day)
    setModalStep("datos-contacto")
  }

  const selectZone = (zone: DeliveryZone) => {
    setSelectedZone(zone)
    setSelectedDay({ label: zone.diaLabel, iso: zone.iso, hours: DELIVERY_HOURS })
    setModalStep("datos-contacto")
  }

  const confirmDatosContacto = () => {
    if (deliveryMode === "envio" && !direccion.trim()) {
      setFormError("Completá la dirección para continuar.")
      return
    }
    if (!telefono.trim()) {
      setFormError("Completá el teléfono para continuar.")
      return
    }
    setFormError(null)
    setModalStep("pago-elegir")
  }

  const buildOrder = (): OrderSummary => {
    const items = Array.from(cart.entries())
      .map(([productId, qty]) => {
        const product = products.find((p) => p.id === productId)
        return product ? { nombre: product.nombre, cantidad: qty, precio: product.precio } : null
      })
      .filter((item): item is { nombre: string; cantidad: number; precio: number } => item !== null)

    return {
      items,
      subtotal: getSubtotal(),
      deliveryFee: getDeliveryFee(),
      total: getGrandTotal(),
      modo: deliveryMode === "envio" ? "envio" : "retiro",
      dayLabel: selectedDay?.label ?? "",
      hours: selectedDay?.hours ?? "",
      telefono: telefono.trim(),
      puntoNombre: selectedPoint?.nombre,
      puntoDireccion: selectedPoint?.direccion,
      phoneNote: selectedPoint?.phoneNote,
      zona: selectedZone?.zona,
      direccion: deliveryMode === "envio" ? direccion.trim() : undefined,
    }
  }

  const handleMercadoPago = async () => {
    if (!selectedDay || !deliveryMode) return
    setMpLoading(true)
    setMpError(null)

    const order = buildOrder()
    sessionStorage.setItem("pendingOrder", JSON.stringify(order))
    trackOrder(order, { metodoPago: "Mercado Pago", estadoPago: "Pendiente de pago (checkout iniciado)" })

    const items = order.items.map((item) => ({
      title: item.nombre,
      quantity: item.cantidad,
      unit_price: item.precio,
    }))
    if (order.deliveryFee > 0) {
      items.push({ title: "Envío a domicilio", quantity: 1, unit_price: order.deliveryFee })
    }

    try {
      const res = await fetch("/api/mercadopago/preference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, order }),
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
    if (!selectedDay || !deliveryMode) return
    const order = buildOrder()
    const message = buildPedidoMessage(order, { metodoPago: "Transferencia bancaria" })
    trackOrder(order, { metodoPago: "Transferencia bancaria", estadoPago: "Pendiente de comprobante" })
    openWhatsApp(message)
    closeModal()
  }

  return (
    <div className="min-h-screen bg-[#F2F1EF]">
      {/* Header */}
      <header className="bg-[#5E7361] py-6">
        <div className="container mx-auto px-4 flex flex-col items-center">
          <Image
            src="/logo-viacosenza-emily-cream.png"
            alt="Vía Cosenza by Emily Amandio"
            width={752}
            height={191}
            className="h-14 md:h-16 w-auto"
            priority
          />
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
              alfajores y almendras hechos con cariño, para compartir en familia. 🎄
            </p>
            <div className="text-[#5E7361] font-body text-sm uppercase tracking-wide font-bold space-y-1">
              <p>• Retiro en Belgrano o Hurlingham (días y rango horario, es sin coordinación)</p>
              <p>• Envíos en CABA coordinando por WhatsApp</p>
            </div>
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
                <ProductImages images={product.imagenes} alt={product.nombre} />
                <CardContent className="p-6 flex flex-col flex-grow">
                  <div className="flex-grow">
                    <h3 className="text-base font-heading font-bold text-[#5E7361] uppercase tracking-wide mb-2 leading-tight">
                      {product.nombre}
                    </h3>
                    <p className="text-sm text-[#21362C] font-body mb-2 leading-relaxed whitespace-pre-line">
                      {product.descripcion}
                    </p>
                    {product.porciones && (
                      <p className="text-xs text-[#21362C]/70 font-body mb-2">{product.porciones}</p>
                    )}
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
                    ${getSubtotal().toLocaleString("es-AR")}
                  </span>
                </div>
                <p className="text-xs text-[#21362C]/60 font-body mt-1">
                  El envío a domicilio (si lo elegís) suma ${DELIVERY_COST.toLocaleString("es-AR")} aparte.
                </p>
              </div>
              <Button
                onClick={openEntregaModal}
                className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 uppercase font-heading font-bold py-6"
              >
                Hacer el pedido
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal de checkout: entrega -> día/zona -> (datos envío) -> pago */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-[#5E7361] max-h-[90vh] overflow-y-auto">
            <CardContent className="p-6">
              <div className="flex justify-end mb-2">
                <Button onClick={closeModal} variant="ghost" size="sm" className="text-[#21362C]">
                  ✕
                </Button>
              </div>

              {modalStep === "entrega" && (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-6">
                    ¿Cómo querés recibir tu pedido?
                  </h3>
                  <div className="space-y-3">
                    <Button
                      onClick={chooseRetiro}
                      className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6 flex items-center justify-center gap-2"
                    >
                      <MapPin className="w-4 h-4" /> Punto de retiro
                    </Button>
                    <Button
                      onClick={chooseEnvio}
                      className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6 flex items-center justify-center gap-2"
                    >
                      <Truck className="w-4 h-4" /> Envío a domicilio (CABA)
                    </Button>
                    <p className="text-center text-xs text-[#21362C]/60 font-body pt-1">
                      El envío tiene un costo fijo de ${DELIVERY_COST.toLocaleString("es-AR")}.
                    </p>
                  </div>
                </>
              )}

              {modalStep === "retiro-punto" && (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-6">
                    Elegí el punto de retiro
                  </h3>
                  <div className="space-y-3">
                    {visiblePickupPoints.map((point) => (
                      <button
                        key={point.id}
                        onClick={() => selectPickupPoint(point)}
                        className="w-full text-left rounded-lg border border-[#5E7361]/30 p-4 hover:bg-[#5E7361]/5 transition-colors"
                      >
                        <p className="font-heading font-bold text-[#5E7361] uppercase text-sm">{point.nombre}</p>
                        <p className="text-xs text-[#21362C]/80 font-body mt-1">{point.direccion}</p>
                        <p className="text-xs text-[#21362C]/60 font-body mt-1">
                          {point.days.map((d) => d.label).join(" · ")}
                        </p>
                      </button>
                    ))}
                    <Button
                      onClick={() => setModalStep("entrega")}
                      variant="outline"
                      className="w-full border-[#5E7361] text-[#5E7361] hover:bg-[#5E7361]/10 font-heading font-bold"
                    >
                      Volver
                    </Button>
                  </div>
                </>
              )}

              {modalStep === "retiro-dia" && selectedPoint && (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-2">
                    ¿Qué día retirás?
                  </h3>
                  <div className="flex flex-col items-center gap-1 mb-6 text-[#21362C] font-body text-sm">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" /> {selectedPoint.direccion}
                    </span>
                    {selectedPoint.phoneNote && (
                      <span className="text-xs text-[#21362C]/70 mt-1">{selectedPoint.phoneNote}</span>
                    )}
                  </div>
                  <div className="space-y-3">
                    {selectedPoint.days.map((day) => (
                      <Button
                        key={day.iso}
                        onClick={() => selectPickupDay(day)}
                        className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6 flex flex-col leading-tight"
                      >
                        <span>{day.label}</span>
                        <span className="text-xs font-normal opacity-80 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {day.hours}
                        </span>
                      </Button>
                    ))}
                    <Button
                      onClick={() => setModalStep("retiro-punto")}
                      variant="outline"
                      className="w-full border-[#5E7361] text-[#5E7361] hover:bg-[#5E7361]/10 font-heading font-bold"
                    >
                      Volver
                    </Button>
                  </div>
                </>
              )}

              {modalStep === "envio-zona" && (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-2">
                    Elegí tu zona de envío
                  </h3>
                  <p className="text-center text-xs text-[#21362C]/70 font-body mb-6 flex items-center justify-center gap-1">
                    <Clock className="w-4 h-4" /> Horario de entrega: {DELIVERY_HOURS}
                  </p>
                  <div className="space-y-4">
                    {visibleDeliveryZones.map((zone) => (
                      <button
                        key={zone.zona}
                        onClick={() => selectZone(zone)}
                        className="w-full text-left rounded-lg border border-[#5E7361]/30 p-4 hover:bg-[#5E7361]/5 transition-colors"
                      >
                        <p className="font-heading font-bold text-[#5E7361] uppercase text-sm">
                          Zona {zone.zona} — {zone.diaLabel}
                        </p>
                        <p className="text-xs text-[#21362C]/80 font-body mt-1 leading-relaxed">
                          {zone.barrios.join(", ")}
                        </p>
                      </button>
                    ))}
                    <Button
                      onClick={() => setModalStep("entrega")}
                      variant="outline"
                      className="w-full border-[#5E7361] text-[#5E7361] hover:bg-[#5E7361]/10 font-heading font-bold"
                    >
                      Volver
                    </Button>
                  </div>
                </>
              )}

              {modalStep === "datos-contacto" && (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-2">
                    {deliveryMode === "envio" ? "Datos de entrega" : "Datos de contacto"}
                  </h3>
                  {deliveryMode === "envio" && selectedZone && (
                    <p className="text-center text-xs text-[#21362C]/70 font-body mb-6">
                      Zona {selectedZone.zona} — {selectedZone.diaLabel} — {DELIVERY_HOURS}
                    </p>
                  )}
                  {deliveryMode === "retiro" && selectedPoint && selectedDay && (
                    <p className="text-center text-xs text-[#21362C]/70 font-body mb-6">
                      {selectedPoint.nombre} — {selectedDay.label} — {selectedDay.hours}
                    </p>
                  )}
                  <div className="space-y-4">
                    {deliveryMode === "envio" && (
                      <div>
                        <label className="block text-xs font-bold text-[#21362C] font-body mb-1">Dirección</label>
                        <input
                          type="text"
                          value={direccion}
                          onChange={(e) => setDireccion(e.target.value)}
                          placeholder="Calle, número, piso/depto"
                          className="w-full rounded-md border border-[#5E7361]/40 px-3 py-2 text-sm font-body text-[#21362C] focus:outline-none focus:ring-2 focus:ring-[#5E7361]/40"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-[#21362C] font-body mb-1">Teléfono</label>
                      <input
                        type="tel"
                        value={telefono}
                        onChange={(e) => setTelefono(e.target.value)}
                        placeholder="11 1234-5678"
                        className="w-full rounded-md border border-[#5E7361]/40 px-3 py-2 text-sm font-body text-[#21362C] focus:outline-none focus:ring-2 focus:ring-[#5E7361]/40"
                      />
                    </div>
                    {formError && <p className="text-red-600 text-sm font-body">{formError}</p>}
                    <Button
                      onClick={confirmDatosContacto}
                      className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6"
                    >
                      Continuar
                    </Button>
                    <Button
                      onClick={() => setModalStep(deliveryMode === "envio" ? "envio-zona" : "retiro-dia")}
                      variant="outline"
                      className="w-full border-[#5E7361] text-[#5E7361] hover:bg-[#5E7361]/10 font-heading font-bold"
                    >
                      Volver
                    </Button>
                  </div>
                </>
              )}

              {modalStep === "pago-elegir" && selectedDay && (
                <>
                  <h3 className="text-2xl font-heading font-bold text-[#5E7361] text-center mb-2">¿Cómo pagás?</h3>
                  <p className="text-center text-sm text-[#21362C] font-body mb-2">
                    {deliveryMode === "retiro" ? "Retirás" : "Te llega"} el {selectedDay.label.toLowerCase()}
                  </p>
                  <p className="text-center text-sm font-bold text-[#5E7361] font-body mb-6">
                    Total: ${getGrandTotal().toLocaleString("es-AR")}
                    {getDeliveryFee() > 0 && (
                      <span className="block text-xs font-normal text-[#21362C]/60">
                        (incluye ${DELIVERY_COST.toLocaleString("es-AR")} de envío)
                      </span>
                    )}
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
                      onClick={() => setModalStep("pago-transferencia")}
                      disabled={mpLoading}
                      className="w-full bg-[#5E7361] text-white hover:bg-[#5E7361]/90 font-heading font-bold py-6"
                    >
                      Transferencia bancaria
                    </Button>
                  </div>
                </>
              )}

              {modalStep === "pago-transferencia" && (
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
                    Hacé la transferencia por ${getGrandTotal().toLocaleString("es-AR")} y adjuntá el comprobante en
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
                      onClick={() => setModalStep("pago-elegir")}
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
          <div className="max-w-4xl mx-auto text-center">
            <Image
              src="/logo-viacosenza-emily-cream.png"
              alt="Vía Cosenza by Emily Amandio"
              width={752}
              height={191}
              className="h-12 w-auto mx-auto mb-6"
            />
            <p className="text-white/90 font-body text-sm mb-10">
              Instagram:{" "}
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:underline">
                @viacosenza
              </a>
            </p>
            <div className="grid sm:grid-cols-2 gap-8 text-left font-body text-sm">
              <div className="space-y-4">
                <h4 className="font-heading font-bold uppercase mb-1 text-base">Puntos de retiro</h4>
                {visiblePickupPoints.map((point) => (
                  <div key={point.id}>
                    <p className="font-bold">{point.nombre}</p>
                    <p>{point.direccion}</p>
                    {point.days.map((day) => (
                      <p key={day.iso} className="text-white/80">
                        {day.label} — {day.hours}
                      </p>
                    ))}
                    {point.phoneNote && <p className="text-white/70">{point.phoneNote}</p>}
                  </div>
                ))}
                <p className="pt-2">
                  Coordiná tu retiro por WhatsApp:{" "}
                  <a href={`https://wa.me/${WHATSAPP_NUMBER}`} className="hover:underline">
                    {WHATSAPP_DISPLAY}
                  </a>
                </p>
              </div>
              <div className="space-y-2">
                <h4 className="font-heading font-bold uppercase mb-1 text-base">Envíos en CABA</h4>
                <p>Costo fijo: ${DELIVERY_COST.toLocaleString("es-AR")}</p>
                <p>Horario: {DELIVERY_HOURS}</p>
                <ul className="space-y-1 pt-1">
                  {visibleDeliveryZones.map((zone) => (
                    <li key={zone.zona} className="text-white/80">
                      <span className="font-bold text-white">
                        Zona {zone.zona} — {zone.diaLabel}:
                      </span>{" "}
                      {zone.barrios.join(", ")}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="pt-8 text-white/70 font-body text-sm">
              ¿Sos de otro barrio o preferís ir al local?{" "}
              <a href={TUCAN_URL} target="_blank" rel="noopener noreferrer" className="hover:underline text-[#D99A1E]">
                Pedí en tu local de Vía Cosenza
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
