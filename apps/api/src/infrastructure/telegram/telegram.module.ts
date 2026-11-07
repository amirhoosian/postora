import { Global, Module } from '@nestjs/common';
import { UpdateDispatcher } from '../../application/telegram/update-dispatcher';
import { DraftStateService } from '../../application/telegram/draft-state.service';
import { TelegramBotService } from './telegram-bot.service';
import { CallbackHandler } from '../../application/telegram/callback.handler';
import { StartHandler } from '../../application/telegram/start.handler';
import { AnalyzeHandler } from '../../application/telegram/analyze.handler';
import { FormatHandler } from '../../application/telegram/format.handler';

@Global()
@Module({
  providers: [UpdateDispatcher, TelegramBotService, StartHandler, AnalyzeHandler, CallbackHandler, FormatHandler, DraftStateService],
  exports: [TelegramBotService],
})
export class TelegramModule {}

