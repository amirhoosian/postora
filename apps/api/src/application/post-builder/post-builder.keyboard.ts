import { InlineKeyboard } from 'grammy';
import { BUILDER_ACTIONS, BUILDER_CALLBACK } from './post-builder.messages';
import { CATEGORY_ORDER, POST_CATEGORIES } from './post-categories';
import { TONE_ORDER, WRITING_TONES } from './writing-tones';

/** Mode selection: raw text or a brief/idea. */
export function createModeKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('📝 متن خام دارم', `${BUILDER_CALLBACK.mode}raw`)
    .text('💡 ایده یا اطلاعات اولیه دارم', `${BUILDER_CALLBACK.mode}idea`)
    .row()
    .text('❌ انصراف', BUILDER_CALLBACK.cancel);
}

/** Category selection keyboard (6 categories, two per row). */
export function createCategoryKeyboard(): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  CATEGORY_ORDER.forEach((key, index) => {
    keyboard.text(POST_CATEGORIES[key].fa, `${BUILDER_CALLBACK.category}${key}`);
    if (index % 2 === 1) keyboard.row();
  });
  return keyboard.text('❌ انصراف', BUILDER_CALLBACK.cancel);
}

/** Tone selection keyboard with an optional back button. */
export function createToneKeyboard(withBack = false): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  TONE_ORDER.forEach((key) => {
    keyboard.text(WRITING_TONES[key].fa, `${BUILDER_CALLBACK.tone}${key}`);
    keyboard.row();
  });
  if (withBack) {
    keyboard.text('↩️ بازگشت به پیش‌نمایش', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.back}`);
  }
  return keyboard.text('❌ انصراف', BUILDER_CALLBACK.cancel);
}

/** Refinement keyboard attached to the generated post preview. */
export function createPreviewKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('✏️ ویرایش ورودی', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.edit}`)
    .text('✂️ کوتاه‌تر', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.shorter}`)
    .row()
    .text('📝 مفصل‌تر', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.detail}`)
    .text('🎯 بهبود تیتر', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.headline}`)
    .row()
    .text('📣 دعوت به اقدام', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.cta}`)
    .text('#️⃣ هشتگ', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.tags}`)
    .row()
    .text('🔄 نسخه دیگر', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.version}`)
    .text('🎙 تغییر لحن', BUILDER_CALLBACK.toneChange)
    .row()
    .text('✅ پایان و دریافت نهایی', `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.finish}`);
}

/** Keyboard for states that wait for a text reply but can be aborted. */
export function createAwaitingTextKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text(
    '↩️ بازگشت به پیش‌نمایش',
    `${BUILDER_CALLBACK.action}${BUILDER_ACTIONS.back}`,
  );
}

/** Keyboard used when the builder flow is cancelled or finished. */
export function createBackToMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text('🔙 برگشت به منو', 'menu');
}
