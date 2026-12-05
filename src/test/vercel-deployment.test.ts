import { describe, expect, it } from "vitest";
import { deploymentPatch } from "@/lib/vercel.server";

describe("Vercel deployment state", () => {
  it("saves the public production URL only after READY", () => {
    expect(deploymentPatch({ id: "dpl_one", readyState: "BUILDING", url: "pending.vercel.app" })).not.toHaveProperty("published_url");
    expect(deploymentPatch({ id: "dpl_one", readyState: "READY", url: "deployment-one.vercel.app", alias: ["customer-site.vercel.app"] }).published_url).toBe("https://customer-site.vercel.app");
  });
  it("does not mark a failed deployment as published", () => {
    const result = deploymentPatch({ id: "dpl_bad", readyState: "ERROR", errorCode: "BUILD_FAILED" });
    expect(result.state).toBe("ERROR");
    expect(result).not.toHaveProperty("published_url");
    expect(() => deploymentPatch({ id: "dpl_bad", readyState: "READY", url: "evil.test" })).toThrow();
  });
});