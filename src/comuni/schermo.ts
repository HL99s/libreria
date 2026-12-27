import { useMediaQuery } from '@mantine/hooks'

/** La stessa soglia dei file CSS. */
export const usePc = () => useMediaQuery('(min-width: 800px)', undefined, { getInitialValueInEffect: false })
