// Impostazioni di questo dispositivo. I nomi in localStorage sono quelli delle versioni precedenti: non cambiarli.
const voce = (nome: string) => ({
  get: () => localStorage.getItem(nome),
  set: (v: string) => localStorage.setItem(nome, v),
  togli: () => localStorage.removeItem(nome),
})
const segno = (nome: string) => ({
  get: () => !!localStorage.getItem(nome),
  set: (v: boolean) => (v ? localStorage.setItem(nome, '1') : localStorage.removeItem(nome)),
})

export const chiave = voce('chiave')
export const ordineSalvato = voce('ordine')
export const ordineOggettiSalvato = voce('ordineOggetti')
export const soloQui = segno('soloQui')
export const daInviare = segno('daInviare')

export const collegato = () => !!chiave.get()

/** Aperta dalla schermata Home o come app sul PC, non in una scheda del browser. */
const installata = () => matchMedia('(display-mode: standalone)').matches
/** Il posto in cui stanno chiave e collezione: un altro browser sullo stesso dispositivo ha le sue. */
export const questo = () => (installata() ? 'questa app' : 'questo browser')

/**
 * Safari, e ogni browser su iPhone, elimina i dati di un sito dopo 7 giorni d'uso senza che lo si tocchi. L'app
 * aggiunta alla schermata Home è esclusa: https://webkit.org/tracking-prevention/
 */
export const eliminaDaSolo = () =>
  /Safari\//.test(navigator.userAgent) && !/Chrome\/|Chromium\/|Android/.test(navigator.userAgent) && !installata()
