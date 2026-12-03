#!/usr/bin/env node
// stdio bridge for the hosted ck42x-traffic MCP endpoint.
// Lets stdio-only clients (Claude Desktop, Cursor, mcp-inspector) reach the remote server.
const ENDPOINT = process.env.CK42X_MCP_URL ?? "https://www.ck42x.com/api/v2/mcp";

const forward = async (message) => {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify(message),
  });

  const text = await res.text();
  if (!text.trim()) return null;

  const line = text.split("\n").find((entry) => entry.trimStart().startsWith("{"));

  return JSON.parse(line ?? text);
};

const send = (payload) => {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
};

let buffer = "";

process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;

  let index = buffer.indexOf("\n");

  while (index >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    index = buffer.indexOf("\n");
    if (line) void handle(line);
  }
});

const handle = async (line) => {
  let message;

  try {
    message = JSON.parse(line);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "parse error" } });
    return;
  }

  try {
    const reply = await forward(message);
    if (reply) send(reply);
  } catch (err) {
    if (message.id !== undefined) {
      send({ jsonrpc: "2.0", id: message.id, error: { code: -32603, message: String(err) } });
    }
  }
};
