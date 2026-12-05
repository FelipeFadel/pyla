import type { Category, ProductSummary, Unit } from './api/purchasesApi'
import type { DraftItem } from './draftItem'
import { formatMoney } from '../../shared/format'
import { centsToText, itemValueCents, millisToText, parseCents, parseMillis } from './itemValues'

// O que está digitado no formulário de item, a conferência e a ida e volta para o item.

export interface ItemFields {
  name: string
  // Sugestão escolhida; enquanto houver, a categoria é a do produto.
  product?: ProductSummary
  categoryId: string
  quantity: string
  packageSize: string
  unit: Unit
  fullPrice: string
  discount: string
}

export const EMPTY_ITEM_FIELDS: ItemFields = {
  name: '',
  categoryId: '',
  quantity: '',
  packageSize: '',
  unit: 'KG',
  fullPrice: '',
  discount: '',
}

export type ItemErrors = Partial<Record<Exclude<keyof ItemFields, 'product'>, string>>

export function toItemFields(item: DraftItem): ItemFields {
  return {
    name: item.name,
    product: item.productId
      ? {
          id: item.productId,
          name: item.name,
          category: { id: item.categoryId, name: item.categoryName },
        }
      : undefined,
    // Desfeita a escolha, a categoria é pedida de novo.
    categoryId: item.productId ? '' : item.categoryId,
    quantity: millisToText(item.quantityMillis),
    packageSize: millisToText(item.packageSizeMillis),
    unit: item.unit,
    fullPrice: centsToText(item.fullPriceCents),
    discount: item.discountCents ? centsToText(item.discountCents) : '',
  }
}

// Mesmos limites da API (#3).
const NAME_MAX = 80
const QUANTITY_MAX_MILLIS = 9_999_999
const PACKAGE_SIZE_MAX_MILLIS = 99_999_999
const PRICE_MAX_CENTS = 10_000_000
const DISCOUNT_MAX_CENTS = 2_147_483_647

interface NumberRule {
  parse: (text: string) => number | undefined
  min: number
  max: number
  invalid: string
  tooSmall: string
  tooBig: string
}

// Devolve o número lido ou a mensagem do que há de errado com o texto.
function readNumber(text: string, rule: NumberRule): number | string {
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

function readRequired(text: string, missing: string, rule: NumberRule) {
  return text.trim() ? readNumber(text, rule) : missing
}

// O item pronto para a lista, ou a mensagem de cada campo com problema.
export function readItem(
  fields: ItemFields,
  categories: Category[],
): { item: Omit<DraftItem, 'id'> } | { errors: ItemErrors } {
  const errors: ItemErrors = {}

  const name = fields.name.trim()
  if (!name) errors.name = 'Informe o nome do produto.'
  else if (name.length > NAME_MAX) {
    errors.name = `O nome do produto deve ter no máximo ${NAME_MAX} caracteres.`
  }

  const category = fields.product?.category ?? categories.find((c) => c.id === fields.categoryId)
  if (!category) errors.categoryId = 'Escolha uma categoria.'

  const quantity = readRequired(fields.quantity, 'Informe a quantidade.', {
    parse: parseMillis,
    min: 1,
    max: QUANTITY_MAX_MILLIS,
    invalid: 'A quantidade deve ser um número com até 3 casas decimais.',
    tooSmall: 'A quantidade deve ser maior que zero.',
    tooBig: 'A quantidade deve ser no máximo 9999,999.',
  })
  if (typeof quantity === 'string') errors.quantity = quantity

  const packageSize = readRequired(fields.packageSize, 'Informe o tamanho da embalagem.', {
    parse: parseMillis,
    min: 1,
    max: PACKAGE_SIZE_MAX_MILLIS,
    invalid: 'O tamanho da embalagem deve ser um número com até 3 casas decimais.',
    tooSmall: 'O tamanho da embalagem deve ser maior que zero.',
    tooBig: 'O tamanho da embalagem deve ser no máximo 99999,999.',
  })
  if (typeof packageSize === 'string') errors.packageSize = packageSize

  const fullPrice = readRequired(fields.fullPrice, 'Informe o preço.', {
    parse: parseCents,
    min: 1,
    max: PRICE_MAX_CENTS,
    invalid: 'O preço deve ser um valor em reais, como 8,50.',
    tooSmall: 'O preço deve ser maior que zero.',
    tooBig: `O preço deve ser no máximo ${formatMoney(PRICE_MAX_CENTS)}.`,
  })
  if (typeof fullPrice === 'string') errors.fullPrice = fullPrice

  // Opcional: em branco vale zero.
  const discount = readNumber(fields.discount.trim() || '0', {
    parse: parseCents,
    min: 0,
    max: DISCOUNT_MAX_CENTS,
    invalid: 'O desconto deve ser um valor em reais, como 8,50.',
    tooSmall: 'O desconto não pode ser negativo.',
    tooBig: 'O desconto é grande demais.',
  })
  if (typeof discount === 'string') errors.discount = discount
  else if (typeof fullPrice === 'number' && typeof quantity === 'number') {
    const fullValueCents = itemValueCents({
      fullPriceCents: fullPrice,
      quantityMillis: quantity,
      discountCents: 0,
    })
    if (discount > fullValueCents) {
      errors.discount = `O desconto não pode passar do valor cheio do item (${formatMoney(fullValueCents)}).`
    }
  }

  if (
    Object.keys(errors).length > 0 ||
    !category ||
    typeof quantity !== 'number' ||
    typeof packageSize !== 'number' ||
    typeof fullPrice !== 'number' ||
    typeof discount !== 'number'
  ) {
    return { errors }
  }

  return {
    item: {
      name,
      productId: fields.product?.id,
      categoryId: category.id,
      categoryName: category.name,
      quantityMillis: quantity,
      packageSizeMillis: packageSize,
      unit: fields.unit,
      fullPriceCents: fullPrice,
      discountCents: discount,
    },
  }
}
