import type { Category, ProductSummary, Unit } from './api/purchasesApi'
import type { DraftItem } from './draftItem'
import { formatMoney } from '../../shared/format'
import { readNumber, readPackageSize, readPrice, readRequired } from '../../shared/validation'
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
const DISCOUNT_MAX_CENTS = 2_147_483_647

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

  const packageSize = readPackageSize(fields.packageSize)
  if (typeof packageSize === 'string') errors.packageSize = packageSize

  const fullPrice = readPrice(fields.fullPrice)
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
