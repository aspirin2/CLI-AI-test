import { describe, expect, it } from "vitest";

import { detectGuardrailViolations } from "./checks";

describe("guardrail checks", () => {
  it("flags evidence and approval problems", () => {
    expect(
      detectGuardrailViolations({
        evidenceCount: 0,
        citedEvidenceIds: [],
        finalText: "この提案は必ず成功します。",
        blockingRiskCount: 1,
        approvalRequired: true,
        approvalGranted: false
      })
    ).toEqual([
      "出典不足を警告",
      "根拠のない断定を警告",
      "重大リスクありでは finalize 不可",
      "承認が必要なステージで未承認"
    ]);
  });
});
