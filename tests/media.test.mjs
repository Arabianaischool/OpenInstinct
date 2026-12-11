import { test } from "node:test";
import { strict as assert } from "node:assert";
import { aiToolKey, inspectMcpResult } from "../src/media.ts";

test("Cloudflare MCP tool keys remove hyphens from server IDs", () => {
  assert.equal(aiToolKey("mcp-higgsfield-ai", "generate_image"), "tool_mcphiggsfieldai_generate_image");
});

test("extracts a completed image URL from MCP text JSON", () => {
  const result = inspectMcpResult({ content: [{ type: "text", text: JSON.stringify({ jobs: [{ job_id: "job-1", status: "completed", result_url: "https://cdn.example.com/cat.png", type: "image" }] }) }] }, "image");
  assert.equal(result.assets[0]?.url, "https://cdn.example.com/cat.png");
  assert.equal(result.jobs[0]?.id, "job-1");
});

test("rejects private or plain HTTP media URLs", () => {
  const result = inspectMcpResult({ image_url: "http://127.0.0.1/cat.png", result_url: "https://192.168.1.1/cat.png" }, "image");
  assert.equal(result.assets.length, 0);
});
