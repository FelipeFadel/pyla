import { readPrice } from '../../shared/validation'
import { readComparedPackageSize } from './validation'

export type Unit = 'KG' | 'G' | 'L' | 'ML' | 'UNIT'

export interface PackageFields {
  price: string
  packageSize: string
  unit: Unit
}

type ReferenceUnit = 'kg' | 'L' | 'unidade'

// Quanto da unidade-base (g, mL ou unidade) há em uma unidade digitada e na de referência.
const UNITS: Record<Unit, { reference: ReferenceUnit; base: number; perReference: number }> = {
  G: { reference: 'kg', base: 1, perReference: 1000 },
  KG: { reference: 'kg', base: 1000, perReference: 1000 },
  ML: { reference: 'L', base: 1, perReference: 1000 },
  L: { reference: 'L', base: 1000, perReference: 1000 },
  UNIT: { reference: 'unidade', base: 1, perReference: 1 },
}

// Preço em centavos e tamanho em milésimos da unidade-base, os dois inteiros e positivos.
// Os limites de shared/limits mantêm os dois dentro do que o número representa exato.
function readPackage({ price, packageSize, unit }: PackageFields) {
  const cents = readPrice(price)
  const millis = readComparedPackageSize(packageSize, unit)
  if (typeof cents !== 'number' || typeof millis !== 'number') return undefined
  return { cents, amount: millis * UNITS[unit].base }
}

// O custo de cada embalagem na unidade de referência e qual é a mais barata. Sem
// resultado enquanto alguma não puder ser calculada; com todas calculáveis mas de
// famílias diferentes, 'incompatible'.
export function compareUnitCost(packages: PackageFields[]) {
  const read = packages.map(readPackage).filter((item) => item !== undefined)
  if (read.length !== packages.length) return undefined

  const { reference, perReference } = UNITS[packages[0].unit]
  if (packages.some(({ unit }) => UNITS[unit].reference !== reference)) {
    return 'incompatible' as const
  }

  // Multiplicação cruzada com inteiros: compara cents/amount sem dividir nem arredondar.
  let cheapestIndex = 0
  read.forEach(({ cents, amount }, index) => {
    const cheapest = read[cheapestIndex]
    if (BigInt(cents) * BigInt(cheapest.amount) < BigInt(cheapest.cents) * BigInt(amount)) {
      cheapestIndex = index
    }
  })

  return {
    referenceUnit: reference,
    // Só para exibir: amount está em milésimos, daí o 1000.
    costsCents: read.map(({ cents, amount }) => (cents * perReference * 1000) / amount),
    cheapestIndex,
  }
}
