import { Text, Title } from '@mantine/core'

export function InArrivo({ titolo }: { titolo: string }) {
  return (
    <>
      <Title order={1}>{titolo}</Title>
      <Text mt="sm">
        Questa pagina non fa parte del prototipo. Si possono provare la collezione e la pagina di una serie.
      </Text>
    </>
  )
}
