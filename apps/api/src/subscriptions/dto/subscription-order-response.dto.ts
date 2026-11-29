import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionOrderStatus } from '../../generated/prisma/enums.js';

// Corpo de sucesso, já no envelope { data } do interceptor.

export class SubscriptionOrderDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, format: 'uuid' })
  planId: string;

  /** Preço do plano no momento do pedido, em centavos. */
  @ApiProperty({ type: Number, example: 1990 })
  priceCents: number;

  @ApiProperty({ enum: SubscriptionOrderStatus })
  status: SubscriptionOrderStatus;

  /** Prazo do pedido: criação + 24 horas. */
  @ApiProperty({ type: Date })
  expiresAt: Date;

  @ApiProperty({ type: Date })
  createdAt: Date;
}

export class SubscriptionOrderEnvelopeDto {
  @ApiProperty({ type: SubscriptionOrderDto })
  data: SubscriptionOrderDto;
}
