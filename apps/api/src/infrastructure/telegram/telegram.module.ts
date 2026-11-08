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
import { PostBuilderMessageHandler } from '../../application/post-builder/post-builder-message.handler';
import { PostBuilderCallbackHandler } from '../../application/post-builder/post-builder-callback.handler';
import { PostBuilderSessionService } from '../../application/post-builder/post-builder-session.service';
import { PostComposerService } from '../../application/post-builder/post-composer.service';

/**
 * Provider order matters: handlers self-register with the dispatcher on module
 * init in declaration order. The Post Builder handlers precede the generic
 * analyze/callback handlers so an active builder conversation wins routing.
 */
@Global()
@Module({
  providers: [
    UpdateDispatcher,
    TelegramBotService,
    StartHandler,
    PostBuilderMessageHandler,
    PostBuilderCallbackHandler,
    AnalyzeHandler,
    AccountHandler,
    CallbackHandler,
    FormatHandler,
    DraftStateService,
    PostFormatterService,
    UserService,
    PostBuilderSessionService,
    PostComposerService,
  ],
  exports: [TelegramBotService],
})
export class TelegramModule {}
