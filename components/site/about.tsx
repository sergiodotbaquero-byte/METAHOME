import { Distinto, SectionHead } from "@/components/site/section-head"
import { site } from "@/lib/site"
import { Escarapela } from "@/components/site/escarapela"

export function About() {
  return (
    <section id="nosotros" aria-labelledby="nosotros-title" className="overflow-x-clip py-24 md:py-36">
      <div className="shell">
        <SectionHead n={4} label="Nosotros" crumb="nosotros" titleId="nosotros-title" title="Somos dos." />

        <div className="mt-14 grid gap-12 md:mt-20 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
          <p className="reveal type-body max-w-[46ch] text-body">
            Fundamos METALEVEL code para hacer páginas que se noten en el resultado, no en el discurso. Cuando nos
            escribes, hablas con quienes la van a hacer.
          </p>
          <p className="type-crumb mt-6 text-gris-tenue">
            <span aria-hidden="true" className="text-ultramar-claro">●</span> Agarra una credencial y lánzala.
          </p>
          </div>
          {/* Las escarapelas cuelgan del borde de arriba: se agarran y se lanzan. */}
          <div className="-mx-4 grid grid-cols-2 sm:mx-0 lg:col-span-7 lg:col-start-6">
            {site.founders.map((f, i) => (
              <Escarapela key={f.name} founder={f} index={i} />
            ))}
          </div>
        </div>

        <p className="reveal type-statement mt-28 max-w-[14ch] text-balance text-heading md:mt-40">
          Una plantilla <Distinto className="mx-[0.04em]" /> una página pensada.
        </p>
      </div>
    </section>
  )
}
