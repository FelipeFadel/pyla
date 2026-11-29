import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';
import { verifyWebhookSignature } from './webhook-signature.js';

export interface WebhookRequest {
  query: Record<string, unknown>;
  body: unknown;
  signature: string | undefined;
  requestId: string | undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

@Injectable()
export class WebhooksService {
  constructor(
    private readonly repository: SubscriptionsRepository,
    private readonly clock: Clock,
    private readonly config: ConfigService,
  ) {}

  // A assinatura é conferida antes de qualquer leitura de estado ou consulta
  // ao gateway. O evento é gravado em todos os casos (RN18).
  async handle(req: WebhookRequest): Promise<void> {
    const dataId = text(req.query['data.id']);
    const type = text(req.query.type) ?? 'unknown';
    const payload = req.body ?? {};

    const valid = verifyWebhookSignature({
      signatureHeader: req.signature,
      requestId: req.requestId,
      dataId,
      secret: this.config.getOrThrow<string>('MP_WEBHOOK_SECRET'),
      now: this.clock.now(),
    });
    const base = { type, gatewayPaymentId: dataId, payload };

    if (!valid) {
      await this.repository.recordWebhookEvent({
        ...base,
        signatureValid: false,
        outcome: 'SIGNATURE_INVALID',
      });
      throw new UnauthorizedException({ message: 'Assinatura inválida.' });
    }

    // Nesta tarefa nenhum tipo tem efeito (nem type=payment): o processamento
    // do pagamento vem nas tarefas seguintes. Por ora, só registra.
    await this.repository.recordWebhookEvent({
      ...base,
      signatureValid: true,
      outcome: 'IGNORED',
    });
  }
}
