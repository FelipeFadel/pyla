import { formatMoney } from '../../shared/format'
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

type Package = NonNullable<ReturnType<typeof readPackage>>

// Multiplicação cruzada com inteiros: compara cents/amount sem dividir nem arredondar.
// Negativo se a custa menos que b, zero se custam exatamente o mesmo.
function compareExact(a: Package, b: Package) {
  const difference = BigInt(a.cents) * BigInt(b.amount) - BigInt(b.cents) * BigInt(a.amount)
  return Number(difference > 0n) - Number(difference < 0n)
}

// O custo de cada embalagem na unidade de referência, quais são as mais baratas (mais
// de uma é empate) e com quantas casas exibir. Sem resultado enquanto alguma não
// puder ser calculada; com todas calculáveis mas de famílias diferentes, 'incompatible'.
export function compareUnitCost(packages: PackageFields[]) {
  const read = packages.map(readPackage).filter((item) => item !== undefined)
  if (read.length !== packages.length) return undefined

  const { reference, perReference } = UNITS[packages[0].unit]
  if (packages.some(({ unit }) => UNITS[unit].reference !== reference)) {
    return 'incompatible' as const
  }

  const cheapest = read.reduce((best, item) => (compareExact(item, best) < 0 ? item : best))
  // Só para exibir: amount está em milésimos, daí o 1000.
  const costsCents = read.map(({ cents, amount }) => (cents * perReference * 1000) / amount)

  // Custos diferentes que sairiam iguais na tela com as 2 casas de sempre.
  const looksEqual = read.some((item, i) =>
    read.some(
      (other, j) =>
        compareExact(item, other) !== 0 &&
        formatMoney(costsCents[i]) === formatMoney(costsCents[j]),
    ),
  )

  return {
    referenceUnit: reference,
    costsCents,
    cheapestIndexes: read.flatMap((item, index) =>
      compareExact(item, cheapest) === 0 ? [index] : [],
    ),
    decimals: looksEqual ? (4 as const) : (2 as const),
  }
}
