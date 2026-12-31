import { useState } from 'react'
import { Button } from '@mantine/core'
import { inBreve } from '../../domain/riepilogo'
import { base, dati } from '../../services/archivio'
import { useDeposito } from '../../services/deposito'
import { collegato } from '../../services/dispositivo'
import { problema, stato } from '../../services/sincronizza'
import { Importa } from '../../shared/Importa'
import stile from './PaginaCollezione.module.css'

/** Al posto dell'elenco di una collezione vuota. */
export function Vuota({ prima }: { prima: string }) {
  const [importa, setImporta] = useState(false)
  // se le altre collezioni non sono vuote importare potrebbe sostituirle: si fa dalle Impostazioni
  const tutteVuote = !inBreve(useDeposito(dati))
  const errore = useDeposito(problema)
  // finché non si è letto GitHub una volta non si sa se è vuota
  const nonLetta = useDeposito(stato) !== 'Sincronizzato' && collegato() && !base.get()
  if (nonLetta)
    return (
      <div className={stile.vuoto}>
        <p>{errore ? 'La collezione non è ancora arrivata da GitHub.' : 'Scarico la collezione da GitHub…'}</p>
      </div>
    )
  return (
    <div className={stile.vuoto}>
      <p>Questa collezione è vuota. Aggiungi {prima}.</p>
      {tutteVuote && !collegato() && (
        <Button variant="default" onClick={() => setImporta(true)}>
          Importa una copia
        </Button>
      )}
      {importa && <Importa chiudi={() => setImporta(false)} />}
    </div>
  )
}
