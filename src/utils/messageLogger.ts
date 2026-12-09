import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

export interface LoggedMessage {
  receivedAt: string;
  channel: string;
  user: string;
  text: string;
  ts: string;
  subtype?: string;
  threadTs?: string;
}

export class MessageLogger {
  private ready: Promise<string | undefined>;

  constructor(private readonly filePath: string) {
    this.ready = mkdir(dirname(filePath), { recursive: true });
  }

  async log(entry: LoggedMessage): Promise<void> {
    const where = entry.threadTs ? `${entry.channel} (thread)` : entry.channel;
    const kind = entry.subtype ? ` [${entry.subtype}]` : "";
    console.log(`[${entry.receivedAt}] #${where} ${entry.user}${kind}: ${entry.text}`);

    // One JSON object per line, easy to read back or grep later.
    await this.ready;
    await appendFile(this.filePath, JSON.stringify(entry) + "\n", "utf8");
  }
}
