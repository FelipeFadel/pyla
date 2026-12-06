// Corpo de sucesso de GET /summary, já no envelope { data } do interceptor.
import { ApiProperty } from '@nestjs/swagger';

export class SummaryLineDto {
  /** Nome da categoria ou da loja; nulo na linha das compras sem loja (RN09). */
  @ApiProperty({ type: String, nullable: true, example: 'Mercado Bom' })
  name: string | null;

  /** Soma dos itens da linha, cada um pelo preço com desconto, em centavos. */
  @ApiProperty({ type: Number, example: 12990 })
  subtotalCents: number;
}

export class SummaryDto {
  /** Mês do resumo (AAAA-MM), no calendário de America/Sao_Paulo. */
  @ApiProperty({ type: String, example: '2026-12' })
  month: string;

  /** Total gasto no mês: soma do total pago de cada compra confirmada, em centavos. */
  @ApiProperty({ type: Number, example: 45000 })
  totalCents: number;

  /** Desconto de caixa do mês, em centavos, sempre zero ou negativo. */
  @ApiProperty({ type: Number, example: -500 })
  cashDiscountCents: number;

  @ApiProperty({ type: [SummaryLineDto] })
  categories: SummaryLineDto[];

  @ApiProperty({ type: [SummaryLineDto] })
  stores: SummaryLineDto[];
}

export class SummaryEnvelopeDto {
  @ApiProperty({ type: SummaryDto })
  data: SummaryDto;
}
