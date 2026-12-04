import { Body, Controller, Get, Param, Post, Req, Res } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { SESSION_COOKIE } from '../auth/session.constants.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { CreateSubscriptionOrderDto } from './dto/create-subscription-order.dto.js';
import { OrderIdParamDto } from './dto/order-id-param.dto.js';
import { PayOrderEnvelopeDto } from './dto/pay-order-response.dto.js';
import { PayOrderDto } from './dto/pay-order.dto.js';
import { SubscriptionOrderEnvelopeDto } from './dto/subscription-order-response.dto.js';
import { SubscriptionsService } from './subscriptions.service.js';

@ApiTags('subscriptions')
@Controller('subscription-orders')
export class SubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Post()
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary: 'Cria um pedido de assinatura pendente para um plano ativo',
  })
  @ApiResponse({
    status: 201,
    description:
      'Pedido criado em PENDING, com o preço do plano e prazo de 24 horas.',
    type: SubscriptionOrderEnvelopeDto,
  })
  @ApiResponse({
    status: 200,
    description:
      'Já existia um pedido pendente dentro do prazo: devolve o mesmo pedido.',
    type: SubscriptionOrderEnvelopeDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos, com details por campo.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Sem sessão válida.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Plano inexistente ou inativo.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'A assinatura já está ativa.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 500,
    description: 'Erro interno.',
    type: ErrorResponseDto,
  })
  async createOrder(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: CreateSubscriptionOrderDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { created, order } = await this.subscriptionsService.createOrder(
      req.user.id,
      dto,
    );
    // 201 para pedido novo, 200 para o pendente que já existia.
    res.status(created ? 201 : 200);
    return order;
  }

  @Get(':id')
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({ summary: 'Consulta o estado atual de um pedido do usuário' })
  @ApiResponse({
    status: 200,
    description:
      'Pedido com o estado atual: PENDING, PAID, REFUSED ou EXPIRED.',
    type: SubscriptionOrderEnvelopeDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Identificador inválido.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Sem sessão válida.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Pedido inexistente ou de outro usuário.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 500,
    description: 'Erro interno.',
    type: ErrorResponseDto,
  })
  getOrder(
    @Req() req: Request & { user: { id: string } },
    @Param() params: OrderIdParamDto,
  ) {
    return this.subscriptionsService.getOrder(req.user.id, params.id);
  }

  @Post(':id/payments')
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary: 'Paga o pedido com o token de cartão gerado no navegador',
  })
  @ApiResponse({
    status: 201,
    description:
      'Pagamento registrado. Aprovado ou em análise, o pedido segue PENDING: o premium só vem da confirmação assíncrona.',
    type: PayOrderEnvelopeDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos, com details por campo.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Sem sessão válida.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Pedido inexistente ou de outro usuário.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 500,
    description: 'Erro interno.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 502,
    description:
      'Gateway de pagamento fora do ar, lento ou com resposta inesperada. O pedido segue PENDING e pode ser pago de novo.',
    type: ErrorResponseDto,
  })
  payOrder(
    @Req() req: Request & { user: { id: string } },
    @Param() params: OrderIdParamDto,
    @Body() dto: PayOrderDto,
  ) {
    return this.subscriptionsService.payOrder(req.user.id, params.id, dto);
  }
}
