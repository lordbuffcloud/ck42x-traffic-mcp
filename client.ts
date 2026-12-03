// Minimal probe for the ck42x-traffic MCP endpoint.
// Usage: npx tsx client.ts
const ENDPOINT = "https://www.ck42x.com/api/v2/mcp";

type RpcReply = {
  result?: {
    content?: { type: string; text: string }[];
  };
  error?: { code: number; message: string };
};

const call = async (body: object): Promise<RpcReply> => {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  const line = text.split("\n").find((entry) => entry.startsWith("{"));

  return JSON.parse(line ?? text) as RpcReply;
};

const main = async (): Promise<void> => {
  const init = await call({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "ck42x-probe", version: "1" } } });

  console.log("init:", JSON.stringify(init.result ?? init.error));

  const tools = await call({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });

  console.log("tools:", tools.result?.content?.map((entry) => entry.text).join("") ?? JSON.stringify(tools.error));

  const digest = await call({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "traffic_digest", arguments: { limit: 5 } } });

  console.log("digest:", digest.result?.content?.[0]?.text ?? JSON.stringify(digest.error));
};

main().catch((err: Error) => {
  console.error(err);
  process.exitCode = 1;
});
