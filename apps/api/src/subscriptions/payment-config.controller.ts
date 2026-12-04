import { Controller, Get } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SESSION_COOKIE } from '../auth/session.constants.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { PaymentConfigEnvelopeDto } from './dto/payment-config-response.dto.js';
import { SubscriptionsService } from './subscriptions.service.js';

@ApiTags('subscriptions')
@Controller('payment-config')
export class PaymentConfigController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get()
  @ApiCookieAuth(SESSION_COOKIE)
  @ApiOperation({
    summary:
      'Devolve a Public Key do gateway para montar o formulário de cartão',
  })
  @ApiResponse({
    status: 200,
    description:
      'Só a Public Key. O Access Token e o segredo do webhook nunca saem do servidor.',
    type: PaymentConfigEnvelopeDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Sem sessão válida.',
    type: ErrorResponseDto,
  })
  @ApiResponse({
    status: 500,
    description: 'Erro interno.',
    type: ErrorResponseDto,
  })
  getPaymentConfig() {
    return this.subscriptionsService.getPaymentConfig();
  }
}
