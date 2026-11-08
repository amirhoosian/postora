import { Global, Module } from '@nestjs/common';
import { UpdateDispatcher } from '../../application/telegram/update-dispatcher';
import { DraftStateService } from '../../application/telegram/draft-state.service';
import { PostFormatterService } from '../../application/telegram/post-formatter.service';
import { TelegramBotService } from './telegram-bot.service';
import { CallbackHandler } from '../../application/telegram/callback.handler';
import { StartHandler } from '../../application/telegram/start.handler';
import { AnalyzeHandler } from '../../application/telegram/analyze.handler';
import { FormatHandler } from '../../application/telegram/format.handler';
import { UserService } from '../../application/telegram/user.service';
import { AccountHandler } from '../../application/telegram/account.handler';

@Global()
@Module({
  providers: [
    UpdateDispatcher,
    TelegramBotService,
    StartHandler,
    AnalyzeHandler,
    AccountHandler,
    CallbackHandler,
    FormatHandler,
    DraftStateService,
    PostFormatterService,
    UserService,
  ],
  exports: [TelegramBotService],
})
export class TelegramModule {}


