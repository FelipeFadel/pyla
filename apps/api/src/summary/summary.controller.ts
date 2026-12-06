import { Controller, Get, Query, Req } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { SESSION_COOKIE } from '../auth/session.constants.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { SummaryQueryDto } from './dto/summary-query.dto.js';
import { SummaryEnvelopeDto } from './dto/summary-response.dto.js';
import { SummaryService } from './summary.service.js';

@ApiTags('summary')
@Controller('summary')
export class SummaryController {
  constructor(private readonly summaryService: SummaryService) {}

  @Get()
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary:
      'Resumo do mês (padrão: o corrente) por categoria e por loja, das compras confirmadas do usuário',
  })
  @ApiResponse({
    status: 200,
    description:
      'Total do mês, desconto de caixa (zero ou negativo) e subtotais por categoria e por loja.',
    type: SummaryEnvelopeDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Mês mal formado (use AAAA-MM) ou no futuro.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Sem sessão válida.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 403,
    description:
      'Mês anterior ao corrente pedido por usuário gratuito: convite ao plano premium, sem dados.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 500,
    description: 'Erro interno.',
    type: ErrorResponseDto,
  })
  get(
    @Req() req: Request & { user: { id: string } },
    @Query() query: SummaryQueryDto,
  ) {
    return this.summaryService.get(req.user.id, query.month);
  }
}
