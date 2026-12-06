import { Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { PlansModule } from '../plans/plans.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { UsersModule } from '../users/users.module.js';
import { MercadoPagoGateway } from './gateway/mercado-pago.gateway.js';
import { PaymentGateway } from './gateway/payment-gateway.js';
import { PaymentConfigController } from './payment-config.controller.js';
import { SubscriptionsController } from './subscriptions.controller.js';
import { SubscriptionsRepository } from './subscriptions.repository.js';
import { SubscriptionsService } from './subscriptions.service.js';
import { WebhooksController } from './webhooks.controller.js';
import { WebhooksService } from './webhooks.service.js';

@Module({
  imports: [PrismaModule, PlansModule, UsersModule],
  controllers: [
    SubscriptionsController,
    PaymentConfigController,
    WebhooksController,
  ],
  providers: [
    Clock,
    SubscriptionsRepository,
    SubscriptionsService,
    WebhooksService,
    { provide: PaymentGateway, useClass: MercadoPagoGateway },
  ],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
