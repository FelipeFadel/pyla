import {
  Body,
  Controller,
  Headers,
  HttpCode,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { ErrorResponseDto } from '../common/dto/error-response.dto.js';
import { WebhooksService } from './webhooks.service.js';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  // Rota aberta: quem garante a origem é o x-signature, não a sessão. Query e
  // corpo ficam livres (o gateway pode mandar campos a mais), por isso sem DTO.
  @Public()
  @Post('mercadopago')
  @HttpCode(200)
  @ApiOperation({ summary: 'Recebe a notificação de pagamento do Mercado Pago' })
  @ApiResponse({ status: 200, description: 'Notificação registrada.' })
  @ApiResponse({
    status: 401,
    description: 'Assinatura ausente, inválida ou fora da tolerância.',
    type: ErrorResponseDto,
  })
  async receive(
    @Query() query: Record<string, unknown>,
    @Body() body: unknown,
    @Headers('x-signature') signature: string | undefined,
    @Headers('x-request-id') requestId: string | undefined,
  ): Promise<void> {
    await this.webhooksService.handle({ query, body, signature, requestId });
  }
}
