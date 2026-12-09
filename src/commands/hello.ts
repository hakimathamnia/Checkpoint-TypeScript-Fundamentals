import type { AllMiddlewareArgs, App, SlackCommandMiddlewareArgs } from "@slack/bolt";

export function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * Builds the reply for /hello.
 * "/hello"          -> greets the person who typed the command
 * "/hello the team" -> greets whoever is named after the command
 */
export function buildHelloReply(userId: string, text: string, now = new Date()): string {
  const target = text.trim() || `<@${userId}>`;
  return `${greetingFor(now.getHours())} ${target}! :wave: I'm up and listening to this channel.`;
}

export async function handleHello({
  command,
  ack,
  respond,
  logger,
}: SlackCommandMiddlewareArgs & AllMiddlewareArgs): Promise<void> {
  // Slack expects an acknowledgement within 3 seconds, so ack first.
  await ack();

  logger.info(`/hello used by ${command.user_name} in #${command.channel_name}`);

  await respond({
    response_type: "in_channel",
    text: buildHelloReply(command.user_id, command.text),
  });
}

export function registerHelloCommand(app: App): void {
  app.command("/hello", handleHello);
}
