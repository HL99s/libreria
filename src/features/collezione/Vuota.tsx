import { useState } from 'react'
import { Button } from '@mantine/core'
import { inBreve } from '../../domain/riepilogo'
import { dati } from '../../services/archivio'
import { useDeposito } from '../../services/deposito'
import { collegato } from '../../services/dispositivo'
import { Importa } from '../../shared/Importa'
import stile from './PaginaCollezione.module.css'

/** Al posto dell'elenco di una collezione vuota. */
export function Vuota({ prima }: { prima: string }) {
  const [importa, setImporta] = useState(false)
  // se le altre collezioni non sono vuote importare potrebbe sostituirle: si fa dalle Impostazioni
  const tutteVuote = !inBreve(useDeposito(dati))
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
