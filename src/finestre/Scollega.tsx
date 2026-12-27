import { useEffect, useState, type FormEvent } from 'react'
import { dati, scollega } from '../servizi/archivio'
import { useDeposito } from '../servizi/deposito'
import { daInviare } from '../servizi/dispositivo'
import { sincronizza, stato } from '../servizi/sincronizza'
import { Finestra, Pulsanti } from '../componenti/Finestra'

/** Conferma prima di togliere chiave e collezione da questo dispositivo. */
export function Scollega({ chiudi }: { chiudi: () => void }) {
  // si ridisegna quando arriva una modifica o finisce un invio
  useDeposito(dati)
  useDeposito(stato)
  const [lavoro, setLavoro] = useState(false)
  const perse = daInviare.get()

  // prova a inviare subito ciò che manca: se riesce, l'avviso sparisce
  useEffect(() => {
    if (daInviare.get()) sincronizza()
  }, [])

  function conferma(e: FormEvent) {
    e.preventDefault()
    setLavoro(true)
    scollega()
  }

  return (
    <Finestra id="scollega" chiudi={chiudi}>
      <form onSubmit={conferma}>
        <h2>Scollega questo dispositivo</h2>
        <p>
          Da questo browser vengono tolte la chiave e la copia della collezione. Su GitHub e sugli altri dispositivi non
          cambia nulla. Per ricollegarti servirà di nuovo la chiave.
        </p>
        <p className="errore" role="alert">
          {perse && 'Ci sono modifiche non ancora inviate a GitHub: se scolleghi ora le perdi.'}
        </p>
        <Pulsanti>
          <button type="button" className="testo" onClick={chiudi}>
            Annulla
          </button>
          <button className="pieno" disabled={lavoro}>
            {perse ? 'Scollega e perdi le modifiche' : 'Scollega'}
          </button>
        </Pulsanti>
      </form>
    </Finestra>
  )
}
