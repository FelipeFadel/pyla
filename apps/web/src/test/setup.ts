import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach } from 'vitest'

// O primeiro findBy* espera o carregamento lazy da rota, que passa de 1 s sob carga.
configure({ asyncUtilTimeout: 5_000 })

afterEach(() => {
  cleanup()
})
