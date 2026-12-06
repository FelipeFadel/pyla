import { Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { SummaryController } from './summary.controller.js';
import { SummaryRepository } from './summary.repository.js';
import { SummaryService } from './summary.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [SummaryController],
  providers: [Clock, SummaryRepository, SummaryService],
})
export class SummaryModule {}
