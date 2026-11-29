import { Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { PlansModule } from '../plans/plans.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MercadoPagoGateway } from './gateway/mercado-pago.gateway.js';
import { PaymentGateway } from './gateway/payment-gateway.js';
import { SubscriptionsController } from './subscriptions.controller.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';
import { SubscriptionsService } from './subscriptions.service.js';
import { WebhooksController } from './webhooks.controller.js';
import { WebhooksService } from './webhooks.service.js';

@Module({
  imports: [PrismaModule, PlansModule],
  controllers: [SubscriptionsController, WebhooksController],
  providers: [
    Clock,
    SubscriptionsRepository,
    SubscriptionsService,
    WebhooksService,
    { provide: PaymentGateway, useClass: MercadoPagoGateway },
  ],
})
export class SubscriptionsModule {}
