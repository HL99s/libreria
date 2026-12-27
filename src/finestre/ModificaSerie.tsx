import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { dati } from '../servizi/archivio'
import { inviaCopertina, riduci, useCopertina } from '../servizi/copertine'
import { collegato } from '../servizi/dispositivo'
import { Errore } from '../servizi/github'
import { cambia, nuovoId } from '../servizi/modifiche'
import { campiDi, elenco, salvaSerie } from '../dominio/serie'
import { daTesto, inTesto, norm, oggi } from '../dominio/testi'
import { Anteprima } from '../componenti/Copertina'
import { Finestra, Pulsanti } from '../componenti/Finestra'
import stile from './ModificaSerie.module.css'

/** undefined = invariata, null = tolta, altrimenti l'immagine scelta. */
type Scelta = { blob: Blob; src: string } | null | undefined

interface Props {
  /** null = serie nuova */
  id: string | null
  titoloProposto: string
  chiudi: () => void
  suCreata: (id: string) => void
  suElimina: (id: string) => void
}

export function ModificaSerie({ id, titoloProposto, chiudi, suCreata, suElimina }: Props) {
  // la serie com'era all'apertura: i campi partono da qui e al salvataggio si applicano solo le differenze
  const [s] = useState(() => (id ? dati.get().serie[id] : undefined))
  const [campi] = useState(() => s && campiDi(s))
  const [editori] = useState(() => [...new Set(elenco(dati.get()).flatMap(([, x]) => x.editore || []))].sort())
  const [scelta, setScelta] = useState<Scelta>()
  const [lavoro, setLavoro] = useState<'' | 'leggo' | 'invio'>('')
  const [errore, setErrore] = useState('')
  const attuale = useCopertina(s?.cop)
  // chi aspettava una risposta da rete si ferma se intanto la scheda è stata chiusa
  const montata = useRef(true)
  useEffect(() => {
    montata.current = true
    return () => void (montata.current = false)
  }, [])

  const src = scelta ? scelta.src : scelta === undefined ? attuale : undefined

  async function scegli(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLavoro('leggo')
    let blob: Blob | null = null
    try {
      blob = await riduci(file)
    } catch {
      // messaggio qui sotto
    }
    setLavoro('')
    setErrore(blob ? '' : 'Non riesco a leggere questa immagine.')
    if (blob) setScelta({ blob, src: URL.createObjectURL(blob) })
  }

  async function salva(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (lavoro) return
    const f = new FormData(e.currentTarget)
    const campo = (nome: string) => String(f.get(nome) ?? '').trim()
    const titolo = campo('titolo')
    const posseduti = daTesto(campo('posseduti'))
    if (!titolo) return setErrore('Scrivi il titolo.')
    if (!posseduti) return setErrore('Scrivi i volumi così: 1-12, 14')
    if (elenco(dati.get()).some(([k, x]) => k !== id && norm(x.titolo) === norm(titolo)))
      return setErrore("Questa serie c'è già.")

    const codice = id || nuovoId()
    let copertina: string | null | undefined = scelta === null ? null : undefined
    if (scelta) {
      setLavoro('invio')
      try {
        copertina = await inviaCopertina(codice, scelta.blob)
      } catch (x) {
        setErrore((x instanceof Errore ? x.message : 'Copertina non inviata') + '. Riprova, oppure annulla.')
      }
      if (!montata.current) return
      setLavoro('')
      if (!copertina) return
    }
    cambia(codice, (prima) =>
      salvaSerie(
        prima,
        {
          titolo,
          posseduti,
          altri: campo('altri'),
          editore: campo('editore'),
          aggiunta: campo('aggiunta'),
          usciti: +campo('usciti'),
          extra: campo('extra'),
          prossima: campo('prossima'),
          conclusa: f.has('conclusa'),
          segui: f.has('segui'),
          copertina,
        },
        s,
      ),
    )
    if (!id) suCreata(codice)
    chiudi()
  }

  return (
    <Finestra id="scheda" chiudi={chiudi}>
      <form onSubmit={salva}>
        <h2>{s ? 'Modifica serie' : 'Nuova serie'}</h2>
        <label>
          Titolo
          <input
            name="titolo"
            required
            maxLength={120}
            autoComplete="off"
            defaultValue={campi ? campi.titolo : titoloProposto}
          />
        </label>
        <div className={stile.copertina}>
          <Anteprima src={src} />
          <div>
            {collegato() && (
              <label className={stile.scegli}>
                Scegli copertina
                <input
                  id="file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  // così si può scegliere di nuovo lo stesso file
                  onClick={(e) => (e.currentTarget.value = '')}
                  onChange={scegli}
                />
              </label>
            )}{' '}
            {src && (
              <button type="button" id="togliCopertina" className="testo" onClick={() => setScelta(null)}>
                Togli
              </button>
            )}
            <p id="notaCopertina">
              {!collegato()
                ? 'Per cambiarla collega GitHub.'
                : scelta === undefined && s?.cop && s.copOr
                  ? "È quella dell'edizione originale: puoi sostituirla con una foto."
                  : ''}
            </p>
          </div>
        </div>
        <label>
          Editore
          <input name="editore" list="editori" maxLength={60} autoComplete="off" defaultValue={campi?.editore} />
        </label>
        <datalist id="editori">
          {editori.map((e) => (
            <option key={e} value={e} />
          ))}
        </datalist>
        <label>
          In libreria dal
          <input name="aggiunta" type="date" defaultValue={campi ? campi.aggiunta : oggi()} />
        </label>
        <label>
          Altri titoli, per trovarla
          <input
            name="altri"
            maxLength={200}
            autoComplete="off"
            placeholder="es. Attack on Titan"
            defaultValue={campi?.altri}
          />
        </label>
        <label>
          Volumi usciti in Italia (facoltativo)
          <input name="usciti" type="number" inputMode="numeric" min={0} max={999} defaultValue={campi?.usciti || ''} />
        </label>
        <label>
          Volumi regular che ho
          <input
            name="posseduti"
            autoComplete="off"
            placeholder="es. 1-12, 14"
            defaultValue={campi && inTesto([...campi.posseduti])}
          />
        </label>
        <label>
          Extra
          <input name="extra" autoComplete="off" placeholder="es. Fanbook, Artbook" defaultValue={campi?.extra} />
        </label>
        <label>
          Uscita del prossimo volume
          <input name="prossima" type="date" defaultValue={campi?.prossima} />
        </label>
        <label className={stile.spunta}>
          <input name="conclusa" type="checkbox" defaultChecked={campi?.conclusa} />
          Serie conclusa
        </label>
        <label className={stile.spunta}>
          <input name="segui" type="checkbox" defaultChecked={campi?.segui} />
          La sto completando
        </label>
        <p id="erroreSerie" className="errore" role="alert">
          {errore}
        </p>
        <Pulsanti>
          {id && (
            <button type="button" id="elimina" className="testo rosso" onClick={() => suElimina(id)}>
              Elimina
            </button>
          )}
          <button type="button" className="testo" onClick={chiudi}>
            Annulla
          </button>
          <button id="salva" className="pieno" disabled={!!lavoro}>
            {lavoro === 'invio' ? 'Invio…' : 'Salva'}
          </button>
        </Pulsanti>
      </form>
    </Finestra>
  )
}
