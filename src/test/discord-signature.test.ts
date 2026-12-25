import { generateKeyPairSync, sign } from "crypto";
import { describe, expect, it } from "vitest";
import { verifyDiscordRequestSignature } from "@/lib/discord-signature";

describe("verifyDiscordRequestSignature", () => {
  it("accepts a valid Ed25519 signature over timestamp and raw body", () => {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const publicKeyHex = publicKey
      .export({ format: "der", type: "spki" })
      .subarray(-32)
      .toString("hex");
    const timestamp = "1798158471";
    const body = '{"type":1}';
    const signatureHex = sign(null, Buffer.from(timestamp + body), privateKey).toString("hex");

    expect(verifyDiscordRequestSignature(publicKeyHex, timestamp, body, signatureHex)).toBe(true);
    expect(verifyDiscordRequestSignature(publicKeyHex, timestamp, `${body} `, signatureHex)).toBe(
      false,
    );
  });

  it("rejects malformed or missing signature fields", () => {
    expect(verifyDiscordRequestSignature("bad", "timestamp", "{}", "bad")).toBe(false);
    expect(verifyDiscordRequestSignature("a".repeat(64), "", "{}", "b".repeat(128))).toBe(false);
  });
});
