import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class PayerIdentificationDto {
  @ApiProperty({ example: 'CPF' })
  @IsString({ message: 'O tipo do documento deve ser um texto.' })
  @IsNotEmpty({ message: 'O tipo do documento é obrigatório.' })
  type: string;

  @ApiProperty({ example: '12345678909' })
  @IsString({ message: 'O número do documento deve ser um texto.' })
  @IsNotEmpty({ message: 'O número do documento é obrigatório.' })
  number: string;
}

export class PayerDto {
  @ApiProperty({ example: 'comprador@exemplo.com' })
  @IsEmail({}, { message: 'O e-mail do pagador é inválido.' })
  email: string;

  @ApiProperty({ type: PayerIdentificationDto })
  @ValidateNested()
  @Type(() => PayerIdentificationDto)
  identification: PayerIdentificationDto;
}

// Dados que o Card Payment Brick entrega. Não há campo de valor: o valor
// vem sempre do pedido, nunca do cliente.
export class PayOrderDto {
  @ApiProperty({ description: 'Token do cartão gerado no navegador.' })
  @IsString({ message: 'O token do cartão deve ser um texto.' })
  @IsNotEmpty({ message: 'O token do cartão é obrigatório.' })
  token: string;

  @ApiProperty({ example: 'visa' })
  @IsString({ message: 'O meio de pagamento deve ser um texto.' })
  @IsNotEmpty({ message: 'O meio de pagamento é obrigatório.' })
  paymentMethodId: string;

  @ApiPropertyOptional({ example: '25' })
  @IsOptional()
  @IsString({ message: 'O emissor deve ser um texto.' })
  issuerId?: string;

  @ApiProperty({ type: PayerDto })
  @ValidateNested()
  @Type(() => PayerDto)
  payer: PayerDto;
}
