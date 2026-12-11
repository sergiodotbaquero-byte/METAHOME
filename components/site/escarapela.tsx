"use client"

import * as React from "react"
import { asset, cn, pad } from "@/lib/utils"

/*
 * Escarapela: una credencial colgada de su cinta. La cinta es una cuerda de
 * puntos (integración de Verlet) fija arriba; la tarjeta cuelga del último
 * punto y se puede agarrar, lanzar y dejar balanceándose. Todo se dibuja por
 * referencia, sin renders de React por cuadro, y el bucle se duerme cuando la
 * cinta se queda quieta o sale de pantalla.
 */

type Founder = { name: string; role: string; photo?: string }

// Una cinta corta y firme: pocos tramos, que no se estiran ni se encogen, y mucho rozamiento.
const SEGMENTS = 7
const SEG_LEN = 31
const ROPE = SEGMENTS * SEG_LEN
const GRAVITY = 0.6
const DAMPING = 0.94
const ITERATIONS = 24
/** Velocidad máxima al soltarla, en px por paso: se puede lanzar, pero no sale disparada. */
const MAX_THROW = 14
/** Inclinación máxima de la tarjeta: se balancea, pero nunca queda de lado. */
const MAX_TILT = 0.55
const STEP = 1000 / 60

type P = { x: number; y: number; px: number; py: number }

export function Escarapela({ founder, index, className }: { founder: Founder; index: number; className?: string }) {
  const stage = React.useRef<HTMLDivElement>(null)
  const card = React.useRef<HTMLDivElement>(null)
  const strap = React.useRef<SVGPathElement>(null)
  const id = React.useId().replace(/:/g, "")

  React.useEffect(() => {
    const el = stage.current
    const cardEl = card.current
    const path = strap.current
    if (!el || !cardEl || !path) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let anchorX = el.clientWidth / 2
    const pts: P[] = []
    // Al entrar en pantalla la tarjeta arranca un poco ladeada y se asienta con un balanceo corto;
    // con movimiento reducido, ya cuelga quieta.
    const start = reduce ? 0 : (index % 2 ? -1 : 1) * 0.35
    for (let i = 0; i <= SEGMENTS; i++) {
      const x = anchorX + Math.sin(start) * i * SEG_LEN
      const y = Math.cos(start) * i * SEG_LEN
      pts.push({ x, y, px: x, py: y })
    }

    let dragging = false
    let grab = { x: 0, y: 0 }
    let target = { x: 0, y: 0 }
    let raf = 0
    let last = 0
    let acc = 0
    let visible = false
    let calm = 0
    let tilt = 0

    const draw = () => {
      let d = `M ${pts[0].x} ${pts[0].y}`
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2
        const my = (pts[i].y + pts[i + 1].y) / 2
        d += ` Q ${pts[i].x} ${pts[i].y} ${mx} ${my}`
      }
      const end = pts[pts.length - 1]
      d += ` L ${end.x} ${end.y}`
      path.setAttribute("d", d)
      // La tarjeta sigue la dirección del último tramo de cinta, con retraso y con tope.
      const a = pts[pts.length - 3]
      const want = Math.atan2(end.y - a.y, end.x - a.x) - Math.PI / 2
      tilt += (Math.max(-MAX_TILT, Math.min(MAX_TILT, want)) - tilt) * 0.3
      const vx = end.x - end.px
      cardEl.style.transform = `translate3d(${end.x}px, ${end.y}px, 0) translateX(-50%) rotate(${tilt}rad) rotateY(${Math.max(-10, Math.min(10, vx * 0.9))}deg)`
    }

    const simulate = () => {
      let energy = 0
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i]
        const vx = (p.x - p.px) * DAMPING
        const vy = (p.y - p.py) * DAMPING
        p.px = p.x
        p.py = p.y
        p.x += vx
        p.y += vy + GRAVITY
        energy += Math.abs(vx) + Math.abs(vy)
      }
      const end = pts[pts.length - 1]
      for (let k = 0; k < ITERATIONS; k++) {
        pts[0].x = anchorX
        pts[0].y = 0
        if (dragging) {
          end.x = target.x
          end.y = target.y
        }
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i]
          const b = pts[i + 1]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const dist = Math.hypot(dx, dy) || 0.0001
          // Cada tramo mide siempre lo mismo: la cinta se dobla, pero no se estira ni se arruga.
          const diff = (dist - SEG_LEN) / dist
          const fixedA = i === 0
          const fixedB = dragging && i + 1 === pts.length - 1
          const wa = fixedA ? 0 : fixedB ? 1 : 0.5
          const wb = fixedB ? 0 : fixedA ? 1 : 0.5
          a.x += dx * diff * wa
          a.y += dy * diff * wa
          b.x -= dx * diff * wb
          b.y -= dy * diff * wb
        }
      }
      return energy
    }

    const frame = (t: number) => {
      raf = 0
      if (!last) last = t
      acc = Math.min(acc + (t - last), STEP * 5)
      last = t
      let energy = 0
      while (acc >= STEP) {
        energy = simulate()
        acc -= STEP
      }
      draw()
      calm = energy < 0.05 && !dragging ? calm + 1 : 0
      if ((visible || dragging) && calm < 30) raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      calm = 0
      if (!raf && (visible || dragging)) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }

    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      // Mientras se arrastra, se escucha en la ventana: si el puntero sale de la tarjeta, no se queda pegada.
      window.addEventListener("pointermove", onMove)
      window.addEventListener("pointerup", onUp)
      window.addEventListener("pointercancel", onUp)
      window.addEventListener("blur", onUp)
      const p = local(e)
      const end = pts[pts.length - 1]
      grab = { x: p.x - end.x, y: p.y - end.y }
      target = { x: end.x, y: end.y }
      dragging = true
      cardEl.dataset.dragging = ""
      // La que se arrastra pasa por encima de la otra.
      el.style.zIndex = "10"
      wake()
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const p = local(e)
      // La cinta no se estira: la tarjeta llega hasta donde da la cinta, no más. Tampoco
      // sube por encima de la cinta ni se sale de su columna (ahí estaría encima de la otra).
      const side = Math.min(ROPE * 0.75, el.clientWidth / 2)
      let tx = Math.max(anchorX - side, Math.min(anchorX + side, p.x - grab.x))
      let ty = Math.max(ROPE * 0.55, p.y - grab.y)
      const dx = tx - anchorX
      const d = Math.hypot(dx, ty)
      if (d > ROPE) {
        tx = anchorX + (dx / d) * ROPE
        ty = (ty / d) * ROPE
      }
      target = { x: tx, y: ty }
      wake()
    }
    const onUp = () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      window.removeEventListener("blur", onUp)
      if (!dragging) return
      dragging = false
      delete cardEl.dataset.dragging
      el.style.zIndex = ""
      // Un lanzamiento con tope: toda la cinta sale a la misma velocidad que la tarjeta, sin latigazo.
      for (const q of pts) {
        const vx = q.x - q.px
        const vy = q.y - q.py
        const v = Math.hypot(vx, vy)
        if (v > MAX_THROW) {
          q.px = q.x - (vx / v) * MAX_THROW
          q.py = q.y - (vy / v) * MAX_THROW
        }
      }
      wake()
    }
    // Con el teclado: un empujón para que se balancee.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " " && e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
      e.preventDefault()
      const end = pts[pts.length - 1]
      end.px = end.x + (e.key === "ArrowLeft" ? 8 : -8)
      wake()
    }

    cardEl.addEventListener("pointerdown", onDown)
    cardEl.addEventListener("keydown", onKey)

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    })
    io.observe(el)
    const ro = new ResizeObserver(() => {
      anchorX = el.clientWidth / 2
      wake()
    })
    ro.observe(el)
    draw()

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      cardEl.removeEventListener("pointerdown", onDown)
      cardEl.removeEventListener("keydown", onKey)
      onUp()
    }
  }, [index])

  const initials = founder.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")

  return (
    <div ref={stage} className={cn("relative h-[33rem] [perspective:900px] sm:h-[37rem]", className)}>
      {/* La cinta, con el nombre de la marca impreso a lo largo. */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={`cinta-${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="#2f55ee" />
            <stop offset="0.5" stopColor="#4168ff" />
            <stop offset="1" stopColor="#2f55ee" />
          </linearGradient>
        </defs>
        <path ref={strap} id={`camino-${id}`} fill="none" stroke={`url(#cinta-${id})`} strokeWidth={18} strokeLinecap="round" />
        <text className="fill-white/85 font-mono text-[9px] font-medium tracking-[0.22em] uppercase" dy="3">
          <textPath href={`#camino-${id}`} startOffset="6">
            metalevel code · metalevel code · metalevel code ·
          </textPath>
        </text>
      </svg>

      <div
        ref={card}
        tabIndex={0}
        role="group"
        aria-roledescription="credencial"
        aria-label={`${founder.name}, ${founder.role}. Arrástrala o usa las flechas para moverla.`}
        className="absolute top-0 left-0 w-36 origin-top cursor-grab touch-none select-none will-change-transform data-[dragging]:cursor-grabbing sm:w-56"
      >
        {/* El gancho de metal. */}
        <div
          aria-hidden="true"
          className="relative z-10 mx-auto -mb-2 h-6 w-4 rounded-t-full rounded-b-sm border-2 border-[#c9ced8] bg-gradient-to-b from-[#e6e9ee] to-[#8d94a1] shadow"
        />
        {/* La tarjeta es la foto, de borde a borde. */}
        <div className="relative aspect-[5/7] overflow-clip rounded-2xl bg-gradient-to-br from-ultramar to-[#1f2f80] shadow-[0_30px_50px_-20px_rgb(0_0_0/0.75)] ring-1 ring-white/15">
          {founder.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={asset(founder.photo)}
              alt=""
              draggable={false}
              className="absolute inset-0 size-full object-cover"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute inset-0 grid place-items-center pb-10 text-5xl font-light tracking-tight text-white/90 sm:text-7xl"
            >
              {initials}
            </span>
          )}
          {/* Brillo de plástico y sombra abajo para que el texto se lea sobre cualquier foto. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(135deg,rgb(255_255_255/0.18)_0%,transparent_35%),linear-gradient(to_top,rgb(10_12_16/0.85)_0%,rgb(10_12_16/0.35)_38%,transparent_60%)]"
          />
          {/* La ranura de la cinta, troquelada en la tarjeta. */}
          <div aria-hidden="true" className="absolute top-3 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-black/55 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)] sm:w-12" />
          <span className="type-label absolute top-7 left-3 rounded-sm bg-black/35 px-1.5 text-[0.5625rem] text-white backdrop-blur-sm sm:top-8 sm:text-[0.625rem]">
            nivel {pad(index + 1)}
          </span>
          <div className="absolute inset-x-0 bottom-0 p-3 text-white sm:p-4">
            <p className="text-[0.9375rem] leading-tight font-medium tracking-tight sm:text-xl">{founder.name}</p>
            <div className="mt-1.5 flex items-end justify-between gap-2">
              <p className="type-crumb text-[0.6875rem] text-white/70 sm:text-[0.75rem]">{founder.role}</p>
              <p className="type-label hidden text-[0.5625rem] whitespace-nowrap text-ultramar-claro sm:block">METALEVEL code</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
