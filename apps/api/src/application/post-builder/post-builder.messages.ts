/**
 * Centralized Persian UI strings for the Post Builder conversation.
 * The project has no localization infrastructure yet, so labels are Persian
 * (matching the existing handlers) while data keys stay English.
 */

export const BUILDER_MESSAGES = {
  chooseMode:
    '🛠 <b>ساخت پست</b>\n\nچه نوع ورودی دارید؟',
  sendRawText:
    '📝 متن خام خود را ارسال کنید. هر چه دارید بفرستید؛ ساختار، تیتر و پاراگراف‌ها را منظم می‌کنم.',
  sendBrief:
    '💡 ایده یا اطلاعات اولیه خود را بنویسید. هر خط یک نکته باشد؛ فقط از همین اطلاعات پست می‌سازم و چیزی به آن اضافه نمی‌کنم.',
  inputTooShort:
    '⚠️ متن دریافتی خیلی کوتاه یا خالی است. لطفاً متن کامل‌تری ارسال کنید.',
  inputTooLong:
    '⚠️ متن بیش از حد مجاز است. لطفاً آن را به دو بخش تقسیم کنید و بخش اول را ارسال کنید.',
  mediaNotSupported:
    '⚠️ در این مرحله فقط متن ارسال کنید.',
  chooseCategory: '🗂 دسته‌بندی پست را انتخاب کنید:',
  chooseTone: '🎙 لحن نوشتن را انتخاب کنید:',
  composing: '⏳ در حال ساخت پست…',
  chooseToneChange: '🎙 لحن جدید را انتخاب کنید؛ پست با همان محتوا بازسازی می‌شود:',
  promptDetail:
    '📝 چه اطلاعات دیگری اضافه شود؟ موارد جدید را ارسال کنید تا به محتوای فعلی اضافه شوند. (مثلاً زمان، مکان، ویژگی‌ها). برای بازگشت بدون تغییر، از دکمه زیر استفاده کنید.',
  promptReplace:
    '✏️ متن یا ایده جدید را ارسال کنید تا پست از نو ساخته شود. برای بازگشت بدون تغییر، از دکمه زیر استفاده کنید.',
  shortenedApplied: '✂️ نسخه فشرده ساخته شد (بدون حذف اطلاعات):',
  cannotShortenMore:
    '⚠️ کوتاه‌سازی امن به پایان رسید؛ برای کوتاه‌تر شدن، بخشی که باید حذف شود را خودتان مشخص کنید یا متن کوتاه‌تری ارسال کنید.',
  detailApplied: '📝 اطلاعات جدید اضافه شد:',
  replaceApplied: '✏️ محتوای جدید جایگزین شد:',
  headlineApplied: '🎯 تیتر جایگزین:',
  ctaAdded: '📣 دعوت به اقدام اضافه شد.',
  ctaRemoved: '📣 دعوت به اقدام حذف شد.',
  tagsAdded: '#️⃣ هشتگ‌های پیشنهادی (برگرفته از متن شما) اضافه شد.',
  tagsRemoved: '#️⃣ هشتگ‌ها حذف شدند.',
  versionCreated: '🔄 نسخه دیگری از پست با همان اطلاعات ساخته شد.',
  toneApplied: '🎙 لحن تغییر کرد.',
  finished:
    '✅ پست نهایی شما آماده است. می‌توانید آن را کپی و در کانال یا گروه خود منتشر کنید.',
  invalidOption: '⚠️ گزینه نامعتبر است. لطفاً از دکمه‌های زیر استفاده کنید.',
  sessionTaken: '⚠️ این جلسهٔ ساخت پست متعلق به کاربر دیگری است.',
  canceled: '🛠 ساخت پست لغو شد.',
  unexpectedError: '⚠️ خطایی رخ داد. لطفاً دوباره تلاش کنید.',
} as const;

/** Callback data prefixes routed by PostBuilderHandler. */
export const BUILDER_CALLBACK = {
  start: 'builder:start',
  cancel: 'builder:cancel',
  mode: 'builder:mode:',
  category: 'builder:cat:',
  tone: 'builder:tone:',
  action: 'builder:act:',
  toneChange: 'builder:tonechg',
} as const;

export const BUILDER_ACTIONS = {
  edit: 'edit',
  shorter: 'shorter',
  detail: 'detail',
  headline: 'headline',
  cta: 'cta',
  tags: 'tags',
  version: 'version',
  finish: 'finish',
  back: 'back',
} as const;

export const MAX_INPUT_LENGTH = 4000;
