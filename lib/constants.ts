export const WHATSAPP_NUMBER = "5491161906895"
export const WHATSAPP_DISPLAY = "+54 9 11 6190-6895"
export const TUCAN_URL = "https://pedir.tucan.la/menu/ViaCosenza"
export const INSTAGRAM_URL = "https://www.instagram.com/viacosenza/"

// Datos ficticios: reemplazar por los reales de Vía Cosenza / Emily Amandio.
export const BANK_TRANSFER = {
  alias: "VIACOSENZA.EMILY.MP",
  titular: "Emily Amandio",
}

export const DELIVERY_COST = 12000

export const PICKUP_PHONE_DISPLAY = "11 6190-6895"

export interface PickupDay {
  label: string
  iso: string
  hours: string
}

export interface PickupPoint {
  id: string
  nombre: string
  direccion: string
  phoneNote?: string
  days: PickupDay[]
}

export const PICKUP_POINTS: PickupPoint[] = [
  {
    id: "belgrano",
    nombre: "Retiro en Belgrano",
    direccion: "Báez 650, Belgrano",
    phoneNote: `Al llegar, avisá por celular al ${PICKUP_PHONE_DISPLAY}`,
    days: [
      { label: "Miércoles 16 de diciembre", iso: "2026-12-16", hours: "17 a 21 hs" },
      { label: "Jueves 17 de diciembre", iso: "2026-12-17", hours: "17 a 21 hs" },
      { label: "Viernes 18 de diciembre", iso: "2026-12-18", hours: "17 a 21 hs" },
      { label: "Sábado 19 de diciembre", iso: "2026-12-19", hours: "17 a 21 hs" },
    ],
  },
  {
    id: "hurlingham",
    nombre: "Retiro en Hurlingham",
    direccion: "Manuel Ocampo 1914, Hurlingham",
    days: [
      { label: "Sábado 19 de diciembre", iso: "2026-12-19", hours: "14 a 19 hs" },
      { label: "Miércoles 23 de diciembre", iso: "2026-12-23", hours: "14 a 19 hs" },
    ],
  },
]

export const DELIVERY_HOURS = "9 a 18 hs"

export interface DeliveryZone {
  zona: number
  diaLabel: string
  iso: string
  barrios: string[]
}

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    zona: 1,
    diaLabel: "Miércoles 16 de diciembre",
    iso: "2026-12-16",
    barrios: [
      "Agronomía",
      "Chacarita",
      "Coghlan",
      "La Paternal",
      "Parque Chas",
      "Saavedra",
      "Villa Crespo",
      "Villa Ortúzar",
      "Villa Pueyrredón",
      "Villa Urquiza",
    ],
  },
  {
    zona: 2,
    diaLabel: "Lunes 21 de diciembre",
    iso: "2026-12-21",
    barrios: ["Belgrano", "Colegiales", "Núñez", "Palermo"],
  },
  {
    zona: 3,
    diaLabel: "Jueves 17 de diciembre",
    iso: "2026-12-17",
    barrios: [
      "Flores",
      "Floresta",
      "Liniers",
      "Mataderos",
      "Monte Castro",
      "Parque Avellaneda",
      "Parque Chacabuco",
      "Vélez Sarsfield",
      "Versalles",
      "Villa del Parque",
      "Villa Devoto",
      "Villa General Mitre",
      "Villa Real",
    ],
  },
  {
    zona: 6,
    diaLabel: "Sábado 19 de diciembre",
    iso: "2026-12-19",
    barrios: ["Almagro", "Balvanera", "Boedo", "Caballito", "Recoleta", "San Cristóbal"],
  },
]
