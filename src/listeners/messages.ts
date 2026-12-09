import type { AllMiddlewareArgs, App, SlackEventMiddlewareArgs } from "@slack/bolt";
import type { LoggedMessage, MessageLogger } from "../utils/messageLogger";

type MessageEvent = SlackEventMiddlewareArgs<"message">["message"];

/**
 * The "message" event is a union of many subtypes (edits, deletions,
 * bot messages, joins...). Not all of them carry `user` or `text`,
 * so each field is read only after checking it exists.
 */
export function toLoggedMessage(message: MessageEvent, receivedAt = new Date()): LoggedMessage {
  const user = "user" in message && message.user ? message.user : "unknown";
  const text = "text" in message && message.text ? message.text : "(no text)";
  const threadTs = "thread_ts" in message ? message.thread_ts : undefined;

  return {
    receivedAt: receivedAt.toISOString(),
    channel: message.channel,
    user,
    text,
    ts: message.ts,
    subtype: message.subtype,
    threadTs,
  };
}

export function createMessageListener(logger: MessageLogger) {
  return async ({ message, logger: boltLogger }: SlackEventMiddlewareArgs<"message"> & AllMiddlewareArgs) => {
    try {
      await logger.log(toLoggedMessage(message));
    } catch (error) {
      // A logging problem should never stop the bot from handling the next events.
      boltLogger.error("Could not write message to log file", error);
    }
  };
}

export function registerMessageListener(app: App, logger: MessageLogger): void {
  app.message(createMessageListener(logger));
}
