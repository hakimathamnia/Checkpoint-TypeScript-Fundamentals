import dotenv from "dotenv";

dotenv.config({ quiet: true });

export type ConnectionMode = "socket" | "http";

export interface BotConfig {
  botToken: string;
  signingSecret: string;
  appToken?: string;
  port: number;
  mode: ConnectionMode;
  messageLogFile: string;
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing environment variable: ${name} (see .env.example)`);
  }
  return value;
}

function parsePort(raw: string | undefined): number {
  const port = Number(raw ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid PORT value: "${raw}"`);
  }
  return port;
}

export function loadConfig(): BotConfig {
  const botToken = requireEnv("SLACK_BOT_TOKEN");
  if (!botToken.startsWith("xoxb-")) {
    throw new Error("SLACK_BOT_TOKEN must be a bot token (it starts with xoxb-)");
  }

  // With an app-level token (xapp-) the bot connects through Socket Mode,
  // so it can run locally without exposing a public URL.
  // Without it, Bolt starts an HTTP server that receives the Events API requests.
  const appToken = process.env.SLACK_APP_TOKEN?.trim() || undefined;

  return {
    botToken,
    signingSecret: requireEnv("SLACK_SIGNING_SECRET"),
    appToken,
    port: parsePort(process.env.PORT),
    mode: appToken ? "socket" : "http",
    messageLogFile: process.env.MESSAGE_LOG_FILE?.trim() || "logs/messages.log",
  };
}
