import {
  Button,
  Checkbox,
  Chip,
  createTheme,
  Drawer,
  Modal,
  NativeSelect,
  NumberInput,
  SegmentedControl,
  Switch,
  TextInput,
  type MantineColorsTuple,
} from '@mantine/core'

/** Verde = "ce l'ho", ed è anche il colore dei pulsanti principali. */
const verde: MantineColorsTuple = [
  '#e6f7ef',
  '#cdebdd',
  '#9ed6bd',
  '#6bc09b',
  '#43ad7f',
  '#2aa06d',
  '#1a8a5b',
  '#0f744b',
  '#075f3c',
  '#00492d',
]

const CHIUDI = { 'aria-label': 'Chiudi', size: 44, iconSize: 20 }

export const tema = createTheme({
  primaryColor: 'verde',
  primaryShade: { light: 7, dark: 7 },
  colors: { verde },
  fontFamily: "'Archivo Variable', system-ui, sans-serif",
  headings: { fontFamily: "'Archivo Variable', system-ui, sans-serif", fontWeight: '750' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    // abbastanza grandi per le dita
    ...Object.fromEntries(
      Object.entries({ Button, Checkbox, NativeSelect, NumberInput, Switch, TextInput }).map(([nome, c]) => [
        nome,
        c.extend({ defaultProps: { size: 'md' } }),
      ]),
    ),
    Chip: Chip.extend({ styles: { label: { height: 44 } } }),
    SegmentedControl: SegmentedControl.extend({ styles: { label: { paddingBlock: 'var(--filtro)' } } }),
    // il blocco dello scorrimento inserisce un <style>, vietato dalla CSP: lo fa tema.css
    Modal: Modal.extend({ defaultProps: { lockScroll: false, closeButtonProps: CHIUDI } }),
    Drawer: Drawer.extend({ defaultProps: { lockScroll: false, closeButtonProps: CHIUDI } }),
  },
})
