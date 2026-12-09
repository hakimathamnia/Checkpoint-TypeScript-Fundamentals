import { App, LogLevel } from "@slack/bolt";
import { loadConfig } from "./config";
import { registerHelloCommand } from "./commands/hello";
import { registerMessageListener } from "./listeners/messages";
import { MessageLogger } from "./utils/messageLogger";

async function main(): Promise<void> {
  const config = loadConfig();

  const app = new App({
    token: config.botToken,
    signingSecret: config.signingSecret,
    socketMode: config.mode === "socket",
    appToken: config.appToken,
    logLevel: process.env.NODE_ENV === "production" ? LogLevel.INFO : LogLevel.DEBUG,
  });

  registerHelloCommand(app);
  registerMessageListener(app, new MessageLogger(config.messageLogFile));

  app.error(async (error) => {
    console.error("Unhandled error in a listener:", error);
  });

  await app.start(config.port);

  if (config.mode === "socket") {
    console.log("Slack bot connected (Socket Mode)");
  } else {
    console.log(`Slack bot listening on http://localhost:${config.port}/slack/events`);
  }

  const shutdown = async () => {
    console.log("Stopping the bot...");
    await app.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
