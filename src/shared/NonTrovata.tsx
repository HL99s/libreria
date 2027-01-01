import { Button, Title } from '@mantine/core'
import { Link } from 'react-router'
import { useDeposito } from '../services/deposito'
import { ultimaCollezione } from './collezione'

/** Al posto di una scheda che non c'è, o che è stata eliminata. */
export function NonTrovata({ titolo }: { titolo: string }) {
  const collezione = useDeposito(ultimaCollezione)
  return (
    <>
      <Title order={1}>{titolo}</Title>
      <Button component={Link} to={collezione} mt="md">
        Vai alla collezione
      </Button>
    </>
  )
}
