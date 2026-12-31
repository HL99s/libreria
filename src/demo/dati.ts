// Una collezione inventata, con date calcolate da oggi: senza, dopo un mese la Cronologia sembrerebbe ferma.
import type { Dati, Mappa, Oggetto, Serie } from '../domain/tipi'

const GIORNO = 86_400_000
export function collezioneDemo(adesso = Date.now()): Dati {
  /** Minuti diversi per ogni serie: lo stesso istante in più serie vale come un'importazione. */
  let minuto = 0
  const t = (giorni: number) => adesso - giorni * GIORNO - 60_000 * (giorni ? ++minuto : 0) - 60_000
  const data = (giorni: number) => new Date(adesso - giorni * GIORNO).toLocaleDateString('sv')
  const IMPORTATI = adesso - 400 * GIORNO
  const segna = (quando: number, ...k: (string | number)[]): Mappa => Object.fromEntries(k.map((x) => [x, [1, quando]]))
  const fino = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
  const serie = (giorni: number, x: Partial<Serie>): Serie => ({
    titolo: '',
    conclusa: false,
    segui: false,
    eliminata: false,
    aggiunta: data(giorni),
    t: IMPORTATI,
    vol: {},
    ...x,
  })
  const oggetto = (giorni: number, x: Partial<Oggetto> & Pick<Oggetto, 'tipo' | 'nome'>): Oggetto => ({
    eliminato: false,
    t: IMPORTATI,
    ...(!x.cercato && { aggiunta: data(giorni) }),
    ...x,
  })
  return {
    versione: 1,
    serie: {
      // lunga, con volumi saltati che vanno da soli in "Da comprare"
      s1: serie(400, {
        titolo: 'La lanterna di giada',
        altri: 'Jade Lantern',
        editore: 'Aurora',
        target: 'Shonen',
        generi: ['Avventura', 'Fantasy'],
        segui: true,
        cop: 'demo-s1.jpg',
        vol: { ...segna(IMPORTATI, ...fino(24).filter((n) => n !== 7 && n !== 15)), ...segna(t(3), 25, 26) },
      }),
      // completa, con una variant dello stesso volume e un box
      s2: serie(400, {
        titolo: 'Dodici inverni',
        editore: 'Aurora',
        target: 'Seinen',
        generi: ['Drammatico', 'Storico'],
        conclusa: true,
        cop: 'demo-s2.jpg',
        vol: segna(IMPORTATI, ...fino(12)),
        ed: { ...segna(IMPORTATI, '1|Variant', '|Box'), ...segna(t(20), '12|Limited') },
      }),
      // copertina dell'edizione originale, edizioni da comprare
      s3: serie(35, {
        titolo: 'Caffè sotto la pioggia',
        editore: 'Melograno',
        target: 'Josei',
        generi: ['Romantico'],
        copOr: true,
        cop: 'demo-s3.jpg',
        vol: segna(t(35), 1, 2),
        cerca: segna(t(5), '3|Regular', '3|Variant'),
      }),
      s4: serie(400, {
        titolo: 'Meccanica celeste',
        editore: 'Quadrifoglio',
        target: 'Seinen',
        generi: ['Fantascienza'],
        vol: segna(IMPORTATI, 1, 2, 3),
        ed: segna(IMPORTATI, '4|Deluxe'),
      }),
      s5: serie(400, {
        titolo: 'Il club dei gatti di mezzanotte e altre storie di quartiere',
        editore: 'Melograno',
        vol: segna(IMPORTATI, 1),
      }),
      s6: serie(60, {
        titolo: 'Tamburi',
        editore: 'Quadrifoglio',
        target: 'Shonen',
        generi: ['Sport'],
        vol: segna(t(60), 1, 4),
        segui: true,
      }),
      s7: serie(8, {
        titolo: 'Ali di carta',
        altri: 'Paper Wings',
        editore: 'Aurora',
        target: 'Shojo',
        cop: 'demo-s7.jpg',
        vol: segna(t(8), 1),
        ed: segna(t(1), '|Artbook'),
      }),
      n1: serie(400, {
        titolo: 'Cronache del faro (novel)',
        editore: 'Bussola',
        generi: ['Fantasy'],
        cop: 'demo-n1.jpg',
        vol: segna(IMPORTATI, 1, 2, 3, 4),
        segui: true,
        cerca: segna(t(9), '5|Regular'),
      }),
      n2: serie(12, { titolo: 'La biblioteca dei sogni (novel)', editore: 'Bussola', vol: segna(t(12), 1) }),
      n3: serie(400, {
        titolo: 'Tre giorni a Nord (novel)',
        editore: 'Bussola',
        conclusa: true,
        vol: segna(IMPORTATI, 1, 2),
      }),
    },
    oggetti: {
      f1: oggetto(90, {
        tipo: 'funko',
        nome: 'Astronauta',
        numero: '012',
        gruppo: 'Spazio',
        edizione: 'Chase',
        cop: 'demo-f1.jpg',
      }),
      f2: oggetto(41, { tipo: 'funko', nome: 'Bardo', numero: '105', gruppo: 'Fiabe', cop: 'demo-f2.jpg' }),
      f3: oggetto(41, { tipo: 'funko', nome: 'Drago', numero: '106', gruppo: 'Fiabe', edizione: 'Glow in the dark' }),
      f4: oggetto(2, { tipo: 'funko', nome: 'Pirata', numero: '233', gruppo: 'Mare', note: 'Scatola rovinata' }),
      f5: oggetto(0, { tipo: 'funko', nome: 'Cuoco', numero: '7', gruppo: 'Fiabe', cercato: true }),
      l1: oggetto(200, {
        tipo: 'lego',
        nome: 'Faro',
        numero: '10001',
        gruppo: 'Mare',
        pezzi: 1200,
        cop: 'demo-l1.jpg',
      }),
      l2: oggetto(30, { tipo: 'lego', nome: 'Stazione', numero: '20002', gruppo: 'Città', pezzi: 830 }),
      l3: oggetto(5, { tipo: 'lego', nome: 'Gru', numero: '20017', pezzi: 300 }),
      l4: oggetto(0, { tipo: 'lego', nome: 'Castello', numero: '30003', gruppo: 'Fiabe', pezzi: 2400, cercato: true }),
    },
  }
}
