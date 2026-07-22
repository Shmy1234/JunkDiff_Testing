import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { verifyWebhookSignature } from "./webhooks";

describe("verifyWebhookSignature", () => {
  const body = '{"action":"opened"}';
  const secret = "webhook-secret";
  const valid = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  it("accepts valid signatures", () => expect(verifyWebhookSignature(secret, body, valid)).toBe(true));
  it("rejects invalid or malformed signatures", () => {
    expect(verifyWebhookSignature(secret, body, "sha256=bad")).toBe(false);
    expect(verifyWebhookSignature(secret, body, null)).toBe(false);
  });
});
