"use client"

import * as React from "react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion"
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react"
import { SectionHead } from "@/components/site/section-head"
import { cardFor, phoneShotsFor, projects, PROJECT_EVENT, type Project } from "@/lib/work"
import { cn, pad } from "@/lib/utils"

/** Recorte de la vista al abrirse: los bordes de la fila elegida, medidos desde cada lado de la ventana. */
type Origin = { top: number; right: number; bottom: number; left: number }

const EASE = [0.76, 0, 0.24, 1] as const
const insetOf = (o: Origin | null) =>
  o ? `inset(${o.top}px ${o.right}px ${o.bottom}px ${o.left}px)` : "inset(50% 50% 50% 50%)"
const FULL = "inset(0px 0px 0px 0px)"

/**
 * Trabajo. Una lista de proyectos: al pasar el puntero, la fila se llena de
 * Ultramar y una vista previa sigue al cursor; al elegir una, la fila crece
 * hasta llenar la pantalla y se abre la vista del proyecto.
 */
export function Portfolio() {
  const [hovered, setHovered] = React.useState<number | null>(null)
  const [open, setOpen] = React.useState<{ index: number; origin: Origin | null } | null>(null)
  const rows = React.useRef<(HTMLButtonElement | null)[]>([])
  const trigger = React.useRef<HTMLElement | null>(null)

  const openProject = React.useCallback((index: number) => {
    const row = rows.current[index]
    const r = row?.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    // Si la fila no está en pantalla (se pidió desde el inicio), la vista crece desde el centro.
    const visible = r && r.bottom > 0 && r.top < vh
    trigger.current = row ?? null
    setHovered(null)
    setOpen({
      index,
      origin: visible
        ? { top: Math.max(r.top, 0), right: vw - r.right, bottom: Math.max(vh - r.bottom, 0), left: r.left }
        : null,
    })
  }, [])

  const close = React.useCallback(() => {
    setOpen(null)
    trigger.current?.focus({ preventScroll: true })
  }, [])

  // Una tarjeta del túnel del inicio pide su proyecto.
  React.useEffect(() => {
    const listener = (e: Event) => {
      const i = projects.findIndex((p) => p.id === (e as CustomEvent<string>).detail)
      if (i >= 0) openProject(i)
    }
    window.addEventListener(PROJECT_EVENT, listener)
    return () => window.removeEventListener(PROJECT_EVENT, listener)
  }, [openProject])

  // La fila se llena desde el borde por el que entra el puntero y se vacía por el que sale.
  const setEdge = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.dataset.edge = e.clientY < r.top + r.height / 2 ? "top" : "bottom"
  }

  return (
    <section id="trabajo" aria-labelledby="trabajo-title" className="py-24 md:py-36">
      <div className="shell">
        <SectionHead
          n={2}
          label="Trabajo"
          crumb="trabajo"
          titleId="trabajo-title"
          title="Páginas que resuelven algo."
          intro="Cuatro proyectos recientes, en producción. Abre uno para verlo completo."
          aside
        />
      </div>

      <ul className="mt-14 border-t border-line md:mt-20" onPointerLeave={() => setHovered(null)}>
        {projects.map((p, i) => (
          <li key={p.id} className="border-b border-line">
            <button
              ref={(el) => {
                rows.current[i] = el
              }}
              type="button"
              aria-haspopup="dialog"
              onClick={() => openProject(i)}
              onPointerEnter={(e) => {
                setEdge(e)
                if (e.pointerType === "mouse") setHovered(i)
              }}
              onPointerLeave={setEdge}
              className="group/fila relative block w-full overflow-clip text-left outline-offset-[-2px]"
            >
              {/* El relleno de Ultramar: crece desde el borde por donde entra el puntero. */}
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-top scale-y-0 bg-ultramar transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/fila:scale-y-100 group-focus-visible/fila:scale-y-100 group-data-[edge=bottom]/fila:origin-bottom motion-reduce:transition-none"
              />
              <span className="shell relative grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 py-7 sm:grid-cols-[3rem_1fr_auto] md:grid-cols-[4rem_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:py-9">
                <span className="type-crumb text-label tabular-nums transition-colors duration-300 group-hover/fila:text-white">
                  {pad(i + 1)}
                </span>
                <span className="min-w-0">
                  <span className="type-title block text-heading transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/fila:translate-x-3 motion-reduce:transition-none">
                    {p.name}
                  </span>
                  <span className="type-crumb mt-1 block text-gris-tenue transition-colors duration-300 group-hover/fila:text-white/80 md:hidden">
                    {p.host}
                  </span>
                </span>
                <span className="type-crumb hidden max-w-[34ch] text-gris-texto transition-colors duration-300 group-hover/fila:text-white/85 md:block">
                  {p.built}
                </span>
                <span className="flex items-center gap-4">
                  {/* Sin puntero fino (celular), una miniatura en lugar de la vista previa que sigue al cursor. */}
                  <Thumb project={p} className="hidden w-20 pointer-coarse:sm:block sm:w-32" />
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-6 text-gris-texto transition-[color,rotate] duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/fila:rotate-45 group-hover/fila:text-white"
                  />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <CursorPreview hovered={open ? null : hovered} />

      <AnimatePresence>
        {open ? (
          <ProjectView
            key="vista"
            index={open.index}
            origin={open.origin}
            onClose={close}
            onIndexChange={(index) => setOpen((o) => (o ? { ...o, index } : o))}
          />
        ) : null}
      </AnimatePresence>
    </section>
  )
}

function Thumb({ project, className }: { project: Project; className?: string }) {
  const card = cardFor(project, project.shots[0])
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={card.src}
      srcSet={card.srcSet}
      sizes="8rem"
      alt=""
      loading="lazy"
      decoding="async"
      className={cn("aspect-[2.06/1] rounded-sm object-cover object-top shadow-lg ring-1 ring-white/10", className)}
    />
  )
}

/**
 * La vista previa que sigue al cursor sobre la lista. Se inclina con la
 * velocidad del puntero. Solo con mouse: en un celular no hay cursor que seguir.
 */
function CursorPreview({ hovered }: { hovered: number | null }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 320, damping: 32, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 320, damping: 32, mass: 0.6 })
  const vx = useVelocity(sx)
  const rotate = useTransform(vx, [-2400, 2400], [-12, 12], { clamp: true })
  const [enabled, setEnabled] = React.useState(false)
  const placed = React.useRef(false)

  React.useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)")
    const sync = () => setEnabled(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  React.useEffect(() => {
    if (!enabled) return
    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      // La primera vez aparece donde está el cursor, sin viajar desde la esquina.
      if (!placed.current) {
        sx.jump(e.clientX)
        sy.jump(e.clientY)
        placed.current = true
      }
    }
    window.addEventListener("pointermove", move, { passive: true })
    return () => window.removeEventListener("pointermove", move)
  }, [enabled, x, y, sx, sy])

  if (!enabled) return null
  const visible = hovered !== null

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-40 w-[min(26rem,32vw)]"
      style={{ x: sx, y: sy, rotate: reduce ? 0 : rotate, translateX: "-50%", translateY: "-50%" }}
    >
      <motion.div
        initial={false}
        animate={{ scale: visible ? 1 : 0.4, opacity: visible ? 1 : 0 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="relative aspect-[2.06/1] overflow-clip rounded-md bg-negro shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/15"
      >
        {projects.map((p, i) => {
          const card = cardFor(p, p.shots[0])
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.id}
              src={card.src}
              srcSet={card.srcSet}
              sizes="26rem"
              alt=""
              decoding="async"
              className={cn(
                "absolute inset-0 size-full object-cover object-top transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
                hovered === i ? "scale-100 opacity-100" : "scale-110 opacity-0"
              )}
            />
          )
        })}
        <span className="type-label absolute top-1/2 left-1/2 grid size-16 -translate-1/2 place-items-center rounded-full bg-ultramar text-[0.6875rem] text-white shadow-lg">
          Abrir
        </span>
      </motion.div>
    </motion.div>
  )
}

/** La vista de un proyecto: crece desde su fila hasta llenar la pantalla. */
function ProjectView({
  index,
  origin,
  onClose,
  onIndexChange,
}: {
  index: number
  origin: Origin | null
  onClose: () => void
  onIndexChange: (i: number) => void
}) {
  const reduce = useReducedMotion()
  const project = projects[index]
  const next = projects[(index + 1) % projects.length]
  const phones = phoneShotsFor(project.id)
  const [shot, setShot] = React.useState(0)
  const dialog = React.useRef<HTMLDivElement>(null)
  const closeBtn = React.useRef<HTMLButtonElement>(null)
  const current = project.shots[shot] ?? project.shots[0]
  const main = cardFor(project, current)
  const phone = phones.length ? phones[shot % phones.length] : null

  const step = React.useCallback(
    (dir: number) => setShot((s) => (s + dir + project.shots.length) % project.shots.length),
    [project.shots.length]
  )

  // Al cambiar de proyecto: primera captura y arriba del todo.
  const [shownIndex, setShownIndex] = React.useState(index)
  if (shownIndex !== index) {
    setShownIndex(index)
    setShot(0)
  }
  React.useEffect(() => {
    dialog.current?.scrollTo({ top: 0 })
  }, [index])

  // Mientras está abierta, la página de atrás no se mueve.
  React.useEffect(() => {
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = "hidden"
    closeBtn.current?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = prev
    }
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault()
      onClose()
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault()
      step(e.key === "ArrowRight" ? 1 : -1)
    } else if (e.key === "Tab") {
      // El foco no sale de la vista.
      const items = dialog.current?.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")
      if (!items?.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  }

  return (
    <motion.div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vista-title"
      onKeyDown={onKeyDown}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain"
      initial={reduce ? { opacity: 0 } : { clipPath: insetOf(origin), backgroundColor: "#4168ff" }}
      animate={reduce ? { opacity: 1 } : { clipPath: FULL, backgroundColor: "#131519" }}
      exit={reduce ? { opacity: 0 } : { clipPath: insetOf(origin), backgroundColor: "#4168ff" }}
      transition={
        reduce
          ? { duration: 0.2 }
          : {
              clipPath: { duration: 0.75, ease: EASE },
              backgroundColor: { duration: 0.45, delay: 0.4, ease: "easeOut" },
            }
      }
      style={reduce ? { backgroundColor: "#131519" } : undefined}
    >
      <motion.div
        key={project.id}
        initial={{ opacity: 0, y: reduce ? 0 : 32 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        transition={{ duration: 0.6, delay: reduce ? 0 : 0.45, ease: [0.23, 1, 0.32, 1] }}
      >
        {/* Barra de arriba: dónde estás y cómo salir. */}
        <div className="sticky top-0 z-10 border-b border-line bg-hondo/85 backdrop-blur-md">
          <div className="shell flex items-center justify-between gap-6 py-4">
            <p className="type-crumb min-w-0 truncate text-gris-texto">
              metalevel <span className="text-label">/</span> trabajo <span className="text-label">/</span>{" "}
              <span className="text-white">{project.short}</span>
              <span className="ml-4 text-gris-tenue tabular-nums">
                {pad(index + 1)} / {pad(projects.length)}
              </span>
            </p>
            <button
              ref={closeBtn}
              type="button"
              onClick={onClose}
              className="type-crumb inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-niebla transition-colors duration-150 hover:border-white/40 hover:text-white"
            >
              Cerrar <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="shell pt-12 pb-20 md:pt-16 md:pb-28">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2 id="vista-title" className="type-statement text-balance text-heading lg:col-span-8">
              {project.name}
            </h2>
            <p className="type-body max-w-[40ch] text-body lg:col-span-4 lg:pb-3">{project.client}</p>
          </div>

          {/* El visual: la captura en una ventana de navegador y, encima, el celular. */}
          <div className="relative mt-12 md:mt-16">
            <div className="overflow-clip rounded-lg bg-negro shadow-[0_50px_100px_-40px_rgb(0_0_0/0.8)] ring-1 ring-white/10">
              <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3">
                <span aria-hidden="true" className="flex gap-1.5">
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="size-2.5 rounded-full bg-white/15" />
                  <span className="size-2.5 rounded-full bg-white/15" />
                </span>
                <span className="type-crumb mx-auto truncate rounded-full bg-white/[0.06] px-4 py-1 text-[0.75rem] text-gris-texto">
                  {project.host}
                </span>
                <span aria-hidden="true" className="w-12" />
              </div>
              <div className="relative aspect-[2.06/1] bg-hondo">
                <AnimatePresence initial={false}>
                  <motion.img
                    key={main.src}
                    src={main.src}
                    srcSet={main.srcSet}
                    sizes="(min-width: 1500px) 1400px, 94vw"
                    alt={main.alt}
                    decoding="async"
                    className="absolute inset-0 size-full object-cover object-top"
                    initial={{ opacity: 0, scale: reduce ? 1 : 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
                  />
                </AnimatePresence>
              </div>
            </div>

            {phone ? (
              <div className="absolute -right-2 -bottom-10 hidden w-[17%] min-w-36 rounded-[1.6rem] bg-black p-1.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/15 md:block lg:-right-6">
                <div className="relative aspect-[4/5] overflow-clip rounded-[1.25rem] bg-hondo">
                  <AnimatePresence initial={false}>
                    <motion.img
                      key={phone.src}
                      src={phone.src}
                      srcSet={phone.srcSet}
                      sizes="14rem"
                      alt={phone.alt}
                      decoding="async"
                      className="absolute inset-0 size-full object-cover object-top"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.5 }}
                    />
                  </AnimatePresence>
                </div>
              </div>
            ) : null}
          </div>

          {/* Las capturas: una tira para pasarlas. */}
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4">
            <p className="type-crumb text-gris-texto" aria-live="polite">
              <span className="text-white tabular-nums">{pad(shot + 1)}</span> <span className="text-label">/</span>{" "}
              <span className="tabular-nums">{pad(project.shots.length)}</span>
              <span className="ml-4 text-niebla">{current.view}</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Captura anterior"
                onClick={() => step(-1)}
                className="grid size-11 place-items-center rounded-full border border-white/15 text-niebla transition-colors hover:border-white/40 hover:text-white"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Captura siguiente"
                onClick={() => step(1)}
                className="grid size-11 place-items-center rounded-full border border-white/15 text-niebla transition-colors hover:border-white/40 hover:text-white"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
          <ul className="-mx-1 mt-5 flex snap-x gap-3 overflow-x-auto px-1 pt-1 pb-3">
            {project.shots.map((s, i) => {
              const c = cardFor(project, s)
              return (
                <li key={s.file} className="w-40 shrink-0 snap-start md:w-48">
                  <button
                    type="button"
                    aria-label={s.view}
                    aria-current={i === shot}
                    onClick={() => setShot(i)}
                    className="group/mini block w-full text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={c.src}
                      srcSet={c.srcSet}
                      sizes="12rem"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={cn(
                        "aspect-[2.06/1] w-full rounded-sm object-cover object-top ring-1 transition-[opacity,box-shadow] duration-200",
                        i === shot
                          ? "opacity-100 ring-2 ring-ultramar"
                          : "opacity-55 ring-white/10 group-hover/mini:opacity-90"
                      )}
                    />
                    <span className={cn("type-crumb mt-2 block truncate", i === shot ? "text-white" : "text-gris-tenue")}>
                      {s.view}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {project.note ? <p className="type-crumb mt-3 text-gris-texto">{project.note}</p> : null}

          <dl className="mt-16 grid gap-10 md:mt-20 md:grid-cols-3 md:gap-12">
            {[
              ["Cliente", project.client],
              ["Lo que hicimos", project.built],
              ["Lo que resuelve", project.solves],
            ].map(([term, text]) => (
              <div key={term} className="border-t border-line pt-5">
                <dt className="type-label text-gris-texto">{term}</dt>
                <dd className="type-body mt-3 text-body">{text}</dd>
              </div>
            ))}
          </dl>

          {/* Un panel privado no se enlaza: la página no anuncia la entrada a un sistema interno. */}
          {project.url ? (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-12 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-medium text-hondo transition-colors duration-150 hover:bg-ultramar hover:text-white"
            >
              Visitar {project.host}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          ) : null}
        </div>

        {/* Siguiente proyecto: toda la franja es el botón. */}
        <button
          type="button"
          onClick={() => onIndexChange((index + 1) % projects.length)}
          className="group/sig relative block w-full overflow-clip border-t border-line text-left"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 origin-bottom scale-y-0 bg-ultramar transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/sig:scale-y-100 motion-reduce:transition-none"
          />
          <span className="shell relative flex items-end justify-between gap-6 py-14 md:py-20">
            <span>
              <span className="type-label block text-gris-texto group-hover/sig:text-white/80">Siguiente proyecto</span>
              <span className="type-display mt-3 block text-heading">{next.name}</span>
            </span>
            <ArrowRight
              aria-hidden="true"
              className="mb-3 size-8 shrink-0 text-gris-texto transition-transform duration-500 group-hover/sig:translate-x-2 group-hover/sig:text-white"
            />
          </span>
        </button>
      </motion.div>
    </motion.div>
  )
}
