import { Body, Controller, Post, Req } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { SESSION_COOKIE } from '../auth/session.constants.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { CreateSubscriptionOrderDto } from './dto/create-subscription-order.dto.js';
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
    status: 500,
    description: 'Erro interno.',
    type: ErrorResponseDto,
  })
  createOrder(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: CreateSubscriptionOrderDto,
  ) {
    return this.subscriptionsService.createOrder(req.user.id, dto);
  }
}
