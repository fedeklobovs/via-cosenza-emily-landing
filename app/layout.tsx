import type React from "react"
import type { Metadata } from "next"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL("https://emily.viacosenza.com.ar"),
  title: "Vía Cosenza by Emily Amandio — Edición de Fiestas",
  description:
    "Chocolates y dulces navideños de la colaboración Vía Cosenza x Emily Amandio. Coordiná tu pedido por WhatsApp.",
  generator: "v0.app",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "Vía Cosenza by Emily Amandio — Edición de Fiestas",
    description:
      "Chocolates y dulces navideños de la colaboración Vía Cosenza x Emily Amandio. Coordiná tu pedido por WhatsApp.",
    images: [
      {
        url: "/hero-box.jpg",
        width: 1200,
        height: 630,
        alt: "Vía Cosenza by Emily Amandio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vía Cosenza by Emily Amandio — Edición de Fiestas",
    description:
      "Chocolates y dulces navideños de la colaboración Vía Cosenza x Emily Amandio.",
    images: ["/hero-box.jpg"],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  )
}
