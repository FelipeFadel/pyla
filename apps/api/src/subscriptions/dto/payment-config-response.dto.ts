import { ApiProperty } from '@nestjs/swagger';

// Corpo de sucesso, já no envelope { data } do interceptor.

export class PaymentConfigDto {
  /** Public Key do Mercado Pago, feita para o navegador. */
  @ApiProperty({ type: String, example: 'TEST-00000000-0000-0000-0000' })
  publicKey: string;
}

export class PaymentConfigEnvelopeDto {
  @ApiProperty({ type: PaymentConfigDto })
  data: PaymentConfigDto;
}
