import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createMessageListener, toLoggedMessage } from "./messages";
import { MessageLogger } from "../utils/messageLogger";

type ListenerArgs = Parameters<ReturnType<typeof createMessageListener>>[0];
type Message = Parameters<typeof toLoggedMessage>[0];

const receivedAt = new Date("2026-12-09T10:00:00Z");

test("a normal message keeps user, text and channel", () => {
  const message = {
    type: "message",
    channel: "C01",
    user: "U123",
    text: "hello everyone",
    ts: "1765274400.000100",
  } as Message;

  assert.deepEqual(toLoggedMessage(message, receivedAt), {
    receivedAt: "2026-12-09T10:00:00.000Z",
    channel: "C01",
    user: "U123",
    text: "hello everyone",
    ts: "1765274400.000100",
    subtype: undefined,
    threadTs: undefined,
  });
});

test("a deleted message (no user, no text) is still logged", () => {
  const message = {
    type: "message",
    subtype: "message_deleted",
    channel: "C01",
    ts: "1765274400.000200",
  } as Message;

  const logged = toLoggedMessage(message, receivedAt);
  assert.equal(logged.user, "unknown");
  assert.equal(logged.text, "(no text)");
  assert.equal(logged.subtype, "message_deleted");
});

test("the listener writes each message as one JSON line", async () => {
  const dir = await mkdtemp(join(tmpdir(), "slack-bot-"));
  const file = join(dir, "logs", "messages.log");
  const listener = createMessageListener(new MessageLogger(file));
  const originalLog = console.log;
  console.log = () => {};

  try {
    for (const text of ["first", "second"]) {
      await listener({
        message: { type: "message", channel: "C01", user: "U1", text, ts: "1" },
        logger: { error: () => {} },
      } as unknown as ListenerArgs);
    }
  } finally {
    console.log = originalLog;
  }

  const lines = (await readFile(file, "utf8")).trim().split("\n");
  assert.equal(lines.length, 2);
  assert.equal(JSON.parse(lines[1]!).text, "second");
});
