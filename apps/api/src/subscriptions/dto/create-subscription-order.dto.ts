import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateSubscriptionOrderDto {
  @ApiProperty({ description: 'Id do plano escolhido.', format: 'uuid' })
  @IsUUID('all', { message: 'O id do plano deve ser um UUID válido.' })
  planId: string;
}
