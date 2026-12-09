# Checkpoint – TypeScript Fundamentals: Slack Bot

A small Slack bot written in TypeScript with [Bolt for JavaScript](https://slack.dev/bolt-js/) and the Slack Events API.

It does two things:

- answers the `/hello` slash command in the channel where it is typed
- logs every message posted in the channels it has joined (console + `logs/messages.log`)

Author: Hakim Athamnia – [github.com/hakimathamnia](https://github.com/hakimathamnia)

## Project structure

```
src/
├── bot.ts                  entry point: creates the Bolt app and registers the listeners
├── config.ts               reads and validates the environment variables
├── commands/
│   ├── hello.ts            /hello command
│   └── hello.test.ts
├── listeners/
│   ├── messages.ts         "message" event -> log entry
│   └── messages.test.ts
└── utils/
    └── messageLogger.ts    writes messages to the console and to a JSON-lines file
manifest.json               Slack app manifest (scopes, events, /hello)
.env.example                variables to copy into .env
```

The checkpoint asks for a `bot.js` run with `node bot.js`. Since the code is in TypeScript, `src/bot.ts` is compiled by `tsc` into `dist/bot.js`, and `npm start` runs `node dist/bot.js`.

## 1. Create the Slack app

On <https://api.slack.com/apps> click **Create New App**.

**Option A – from the manifest (quickest).** Choose *From an app manifest*, select your workspace and paste the content of `manifest.json`. Scopes, the `message.channels` event and the `/hello` command are created automatically.

**Option B – by hand.**

1. *OAuth & Permissions* > Bot Token Scopes: add `chat:write` and `channels:history`.
2. *Slash Commands*: create `/hello` (this also adds the `commands` scope, needed for slash commands).
3. *Event Subscriptions*: enable events and subscribe to the bot event `message.channels`.
4. *Install App*: install it to the workspace.

Then collect the credentials:

| Variable | Where to find it |
| --- | --- |
| `SLACK_BOT_TOKEN` | OAuth & Permissions > Bot User OAuth Token (`xoxb-...`) |
| `SLACK_SIGNING_SECRET` | Basic Information > App Credentials |
| `SLACK_APP_TOKEN` | Basic Information > App-Level Tokens, scope `connections:write` (`xapp-...`), only for Socket Mode |

Finally, invite the bot to a channel: `/invite @checkpoint-bot`. With `channels:history` the bot only receives messages from public channels it is a member of.

## 2. Run the bot

Requirements: Node.js 20 or later.

```bash
npm install
cp .env.example .env     # then fill in the tokens
npm run build
npm start                # node dist/bot.js
```

During development, `npm run dev` runs the TypeScript directly and restarts on every change.

### Two ways to receive events

- **Socket Mode** (when `SLACK_APP_TOKEN` is set): the bot opens a WebSocket to Slack. Nothing to expose, which is the easiest setup on a local machine.
- **HTTP / Events API** (when `SLACK_APP_TOKEN` is empty): Bolt starts a server on `PORT` and Slack sends the events to `https://<public-url>/slack/events`. Locally you need a tunnel such as `ngrok http 3000`, then use that URL as the *Request URL* in Event Subscriptions and in the `/hello` command settings. In this mode Socket Mode must be turned off in the app settings.

The mode is chosen automatically in `src/config.ts`.

## Usage

In a channel where the bot is present:

```
/hello            ->  Good morning @hakim! :wave: I'm up and listening to this channel.
/hello the team   ->  Good morning the team! :wave: I'm up and listening to this channel.
```

Every message is printed like this:

```
[2026-12-09T09:48:37.811Z] #C01 U123: hi everyone
[2026-12-09T09:48:37.814Z] #C01 (thread) U456: reply in the thread
```

and appended to `logs/messages.log`, one JSON object per line:

```json
{"receivedAt":"2026-12-09T09:48:37.811Z","channel":"C01","user":"U123","text":"hi everyone","ts":"1765272517.811000"}
```

## Implementation notes

- **Typed config.** `loadConfig()` returns a `BotConfig` object and stops the bot right away with a clear message if a variable is missing or if the bot token is not an `xoxb-` token.
- **Message subtypes.** Slack's `message` event is a union type (normal message, edit, deletion, bot message...). Some variants have no `user` or `text`, so `toLoggedMessage()` narrows the type with `in` checks instead of casting, and still logs edits and deletions with their subtype.
- **3-second rule.** The `/hello` handler calls `ack()` before anything else, since Slack shows an error if a command is not acknowledged within 3 seconds.
- **`respond` instead of `say`.** The reply goes through the command's `response_url`, so it works even before the bot is invited to the channel.
- **Robust logging.** A failure while writing the log file is reported by the Bolt logger but does not stop the bot.

## Scripts

| Command | Description |
| --- | --- |
| `npm run build` | compile `src/` to `dist/` |
| `npm start` | start the compiled bot |
| `npm run dev` | run with auto-reload (tsx) |
| `npm run typecheck` | type checking only |
| `npm test` | unit tests (Node test runner) |
