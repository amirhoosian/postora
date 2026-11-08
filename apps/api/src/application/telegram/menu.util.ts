import { InlineKeyboard } from 'grammy';

/**
 * Creates the main menu keyboard used in the start command and callback handling.
 * Centralizes keyboard construction to avoid duplication.
 */
export function createMainMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('دریافت و تحلیل پست', 'analyze')
    .text('راهنمای استفاده', 'help')
    .row()
    .text('آخرین تحلیل', 'last')
    .text('👤 حساب کاربری', 'account');
}
