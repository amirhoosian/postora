/**
 * Framework-independent representation of an incoming Telegram update.
 *
 * This contract is intentionally decoupled from grammY, NestJS, and Prisma so
 * that application services can process updates without depending on the
 * transport framework. Only the fields Postora currently needs are modelled;
 * the full Telegram API schema is not duplicated here.
 */

export interface IncomingChat {
  id: number;
  type: string;
}

export interface IncomingUser {
  id: number;
  isBot: boolean;
  username?: string;
  firstName?: string;
  lastName?: string;
  languageCode?: string;
}

export interface IncomingMessage {
  messageId: number;
  chat: IncomingChat;
  from?: IncomingUser;
  text?: string;
  hasProtectedContent: boolean;
  // Optional media fields for analysis handler
  photo?: unknown[];
  video?: unknown;
  document?: { file_name?: string };
  media_group_id?: string;
}

export interface IncomingCallbackQuery {
  id: string;
  from?: IncomingUser;
  data?: string;
  message?: IncomingMessage;
}

export interface IncomingUpdate {
  updateId: number;
  message?: IncomingMessage;
  callbackQuery?: IncomingCallbackQuery;
}

export function isProtectedUpdate(update: IncomingUpdate): boolean {
  return Boolean(update.message?.hasProtectedContent);
}
