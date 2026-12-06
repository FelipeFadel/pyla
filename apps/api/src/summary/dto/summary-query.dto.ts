import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

export class SummaryQueryDto {
  @ApiPropertyOptional({
    description:
      'Mês do resumo, no formato AAAA-MM (calendário de Brasília). Sem ele, vale o mês corrente. Mês futuro é recusado.',
    example: '2026-12',
    pattern: '^\\d{4}-(0[1-9]|1[0-2])$',
  })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'O mês deve estar no formato AAAA-MM, com mês de 01 a 12.',
  })
  month?: string;
}
