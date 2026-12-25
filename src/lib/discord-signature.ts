import { createPublicKey, verify as verifySignature } from "crypto";

const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export function verifyDiscordRequestSignature(
  publicKeyHex: string,
  timestamp: string,
  body: string,
  signatureHex: string,
) {
  if (!/^[\da-f]{64}$/i.test(publicKeyHex) || !/^[\da-f]{128}$/i.test(signatureHex) || !timestamp)
    return false;
  try {
    const key = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKeyHex, "hex")]),
      format: "der",
      type: "spki",
    });
    return verifySignature(
      null,
      Buffer.from(`${timestamp}${body}`),
      key,
      Buffer.from(signatureHex, "hex"),
    );
  } catch {
    return false;
  }
}
