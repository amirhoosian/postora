import { InlineKeyboard } from 'grammy';
import { BUILDER_CALLBACK } from '../post-builder/post-builder.messages';

/**
 * Creates the main menu keyboard used in the start command and callback handling.
 * Centralizes keyboard construction to avoid duplication.
 */
export function createMainMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('🛠 ساخت پست', BUILDER_CALLBACK.start)
    .text('دریافت و تحلیل پست', 'analyze')
    .row()
    .text('راهنمای استفاده', 'help')
    .text('آخرین تحلیل', 'last')
    .row()
    .text('👤 حساب کاربری', 'account');
}
