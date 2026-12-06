// Leitura e validação do que é digitado. Cada leitura devolve o número do campo ou a
// mensagem do que há de errado com o texto.

import { formatMoney, millisToText, parseCents, parseMillis } from '../format'
import { PACKAGE_SIZE_MAX_MILLIS, PRICE_MAX_CENTS } from '../limits'

interface NumberRule {
  parse: (text: string) => number | undefined
  min: number
  max: number
  invalid: string
  tooSmall: string
  tooBig: string
}

export function readNumber(text: string, rule: NumberRule): number | string {
  const typed = text.trim()
  const value = rule.parse(typed)
  if (value === undefined) {
    // "-1" não é lido, mas o problema dele é o sinal, não o formato.
    const negative = typed.startsWith('-') && rule.parse(typed.slice(1)) !== undefined
    return negative ? rule.tooSmall : rule.invalid
  }
  if (value < rule.min) return rule.tooSmall
  if (value > rule.max) return rule.tooBig
  return value
}

export function readRequired(text: string, missing: string, rule: NumberRule) {
  return text.trim() ? readNumber(text, rule) : missing
}

// Em centavos.
export function readPrice(text: string) {
  return readRequired(text, 'Informe o preço.', {
    parse: parseCents,
    min: 1,
    max: PRICE_MAX_CENTS,
    invalid: 'O preço deve ser um valor em reais, como 8,50.',
    tooSmall: 'O preço deve ser maior que zero.',
    tooBig: `O preço deve ser no máximo ${formatMoney(PRICE_MAX_CENTS)}.`,
  })
}

// Em milésimos da unidade escolhida.
export function readPackageSize(text: string) {
  return readRequired(text, 'Informe o tamanho da embalagem.', {
    parse: parseMillis,
    min: 1,
    max: PACKAGE_SIZE_MAX_MILLIS,
    invalid: 'O tamanho da embalagem deve ser um número com até 3 casas decimais.',
    tooSmall: 'O tamanho da embalagem deve ser maior que zero.',
    tooBig: `O tamanho da embalagem deve ser no máximo ${millisToText(PACKAGE_SIZE_MAX_MILLIS)}.`,
  })
}
