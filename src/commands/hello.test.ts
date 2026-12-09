import { test } from "node:test";
import assert from "node:assert/strict";
import { buildHelloReply, greetingFor, handleHello } from "./hello";

test("greeting depends on the time of day", () => {
  assert.equal(greetingFor(8), "Good morning");
  assert.equal(greetingFor(14), "Good afternoon");
  assert.equal(greetingFor(21), "Good evening");
});

test("/hello without text mentions the user", () => {
  const reply = buildHelloReply("U123", "", new Date(2026, 11, 9, 10));
  assert.match(reply, /^Good morning <@U123>!/);
});

test("/hello with text greets the given name", () => {
  const reply = buildHelloReply("U123", "  the team ", new Date(2026, 11, 9, 15));
  assert.match(reply, /^Good afternoon the team!/);
});

test("handleHello acknowledges first, then replies in the channel", async () => {
  const calls: string[] = [];
  let replyPayload: unknown;

  const args = {
    command: { user_id: "U123", user_name: "hakim", channel_name: "general", text: "" },
    ack: async () => {
      calls.push("ack");
    },
    respond: async (payload: unknown) => {
      calls.push("respond");
      replyPayload = payload;
    },
    logger: { info: () => {} },
  };

  await handleHello(args as unknown as Parameters<typeof handleHello>[0]);

  assert.deepEqual(calls, ["ack", "respond"]);
  assert.equal((replyPayload as { response_type: string }).response_type, "in_channel");
});
