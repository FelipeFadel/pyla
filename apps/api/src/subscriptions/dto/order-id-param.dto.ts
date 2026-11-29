import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class OrderIdParamDto {
  @ApiProperty({ description: 'Id do pedido.', format: 'uuid' })
  @IsUUID('all', { message: 'O id do pedido deve ser um UUID válido.' })
  id: string;
}
