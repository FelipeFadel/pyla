import { readPackageSize } from '../../shared/validation'
import type { Unit } from './unitCost'

// A regra do registro de item, mais a que só a comparação tem: contagem é inteira.
export function readComparedPackageSize(text: string, unit: Unit) {
  const millis = readPackageSize(text)
  if (unit === 'UNIT' && typeof millis === 'number' && millis % 1000 !== 0) {
    return 'Na unidade "unidade", o tamanho da embalagem deve ser um número inteiro.'
  }
  return millis
}
