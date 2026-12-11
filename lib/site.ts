// Datos de METALEVEL code que se muestran en la página. Cámbialos aquí.

export const site = {
  name: "METALEVEL code",
  tagline: "Código de otro nivel.",
  description:
    "Diseño y desarrollo web. Hacemos páginas web pensadas para resolver una necesidad concreta. Bien hechas.",
  /**
   * WhatsApp, solo dígitos con el indicativo del país.
   * Tomado del enlace «Powered by METALEVEL code» del sitio de Faros Training.
   */
  whatsapp: "573017505981",
  whatsappLabel: "+57 301 750 5981",
  whatsappMessage: "Hola, vengo de la página de METALEVEL code.",
  /** Correo de contacto. Mientras sea null, la página muestra «[tu correo]». */
  email: null as string | null,
  city: "Pereira, Colombia",
  /**
   * Las fotos van en public/equipo/ (vertical, 5 : 7, 800 × 1120 px, la cara en la mitad de arriba).
   * Sin foto, la escarapela muestra las iniciales.
   */
  founders: [
    { name: "Santiago Guerra Puertas", role: "Cofundador", photo: "/equipo/santiago-guerra.webp" as string | undefined },
    { name: "Sergio Baquero", role: "Cofundador", photo: "/equipo/sergio-baquero.webp" as string | undefined },
  ],
}

export const whatsappHref = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(site.whatsappMessage)}`

export const nav = [
  { href: "#trabajo", label: "trabajo" },
  { href: "#proceso", label: "proceso" },
  { href: "#nosotros", label: "nosotros" },
  { href: "#contacto", label: "contacto" },
]
