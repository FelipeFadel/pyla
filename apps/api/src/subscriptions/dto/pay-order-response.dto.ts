import { ApiProperty } from '@nestjs/swagger';
import { SubscriptionOrderStatus } from '../../generated/prisma/enums.js';

// Corpo de sucesso, já no envelope { data } do interceptor.

export class PayOrderResultDto {
  @ApiProperty({ type: String, format: 'uuid' })
  orderId: string;

  @ApiProperty({ enum: SubscriptionOrderStatus })
  orderStatus: SubscriptionOrderStatus;

  /** Status do pagamento no gateway: approved, in_process… */
  @ApiProperty({ type: String, example: 'in_process' })
  paymentStatus: string;
}

export class PayOrderEnvelopeDto {
  @ApiProperty({ type: PayOrderResultDto })
  data: PayOrderResultDto;
}
