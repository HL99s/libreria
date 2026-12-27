import { Lista } from '../componenti/Lista'
import comune from '../componenti/Schede.module.css'
import { dataEstesa, oggi } from '../dominio/testi'
import type { Voce } from '../dominio/tipi'

/** Date inserite a mano. La vista compare solo se ce n'è almeno una futura. */
export function Uscite({ voci, suModifica }: { voci: Voce[]; suModifica: (id: string) => void }) {
  const l = voci
    .filter(([, s]) => s.prossima > oggi())
    .toSorted((a, b) => a[1].prossima.localeCompare(b[1].prossima))
  return (
    <Lista vuoto={!l.length && 'Nessuna uscita in programma. La data si inserisce da "Modifica serie".'}>
      {l.map(([id, s]) => (
        <article key={id} className={comune.scheda}>
          <button className={comune.testa} onClick={() => suModifica(id)}>
            <b>
              {s.titolo} {s.usciti + 1}
            </b>
            <small>{dataEstesa(s.prossima)}</small>
          </button>
        </article>
      ))}
    </Lista>
  )
}
