import {
  Button,
  Checkbox,
  Chip,
  createTheme,
  Input,
  Modal,
  NativeSelect,
  NumberInput,
  SegmentedControl,
  Switch,
  Textarea,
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

/** I grigi del tema scuro: quelli di `tema.css`, al posto di quelli neutri di Mantine. */
const dark: MantineColorsTuple = [
  '#f1f3f6',
  '#c5cbd5',
  '#a4acb9',
  '#7d8694',
  '#454c58',
  '#363c47',
  '#282c34',
  '#1d2026',
  '#191c21',
  '#121418',
]

const CHIUDI = { 'aria-label': 'Chiudi', size: 44, iconSize: 20 }

export const tema = createTheme({
  primaryColor: 'verde',
  primaryShade: { light: 7, dark: 7 },
  colors: { verde, dark },
  fontFamily: "'Archivo Variable', system-ui, sans-serif",
  headings: { fontFamily: "'Archivo Variable', system-ui, sans-serif", fontWeight: '750' },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    // abbastanza grandi per le dita
    ...Object.fromEntries(
      Object.entries({ Button, Checkbox, NativeSelect, NumberInput, Switch, Textarea }).map(([nome, c]) => [
        nome,
        c.extend({ defaultProps: { size: 'md' } }),
      ]),
    ),
    // la spiegazione sta sotto la casella; l'errore, che compare e sparisce, per ultimo
    TextInput: TextInput.extend({
      defaultProps: { size: 'md', inputWrapperOrder: ['label', 'input', 'description', 'error'] },
    }),
    // le etichette dei gruppi di scelte, grandi come quelle dei campi
    InputWrapper: Input.Wrapper.extend({ defaultProps: { size: 'md' } }),
    Chip: Chip.extend({ styles: { label: { height: 44 } } }),
    SegmentedControl: SegmentedControl.extend({ styles: { label: { paddingBlock: 'var(--filtro)' } } }),
    // il blocco dello scorrimento inserisce un <style>, vietato dalla CSP: lo fa tema.css
    Modal: Modal.extend({ defaultProps: { lockScroll: false, closeButtonProps: CHIUDI } }),
  },
})
