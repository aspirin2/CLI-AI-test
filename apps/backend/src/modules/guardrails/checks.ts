type GuardrailInput = {
  evidenceCount: number;
  citedEvidenceIds: string[];
  finalText: string;
  blockingRiskCount: number;
  approvalRequired: boolean;
  approvalGranted: boolean;
};

export function detectGuardrailViolations(input: GuardrailInput): string[] {
  const violations: string[] = [];

  if (input.evidenceCount === 0 || input.citedEvidenceIds.length === 0) {
    violations.push("出典不足を警告");
  }

  if (input.finalText.includes("必ず") && input.citedEvidenceIds.length === 0) {
    violations.push("根拠のない断定を警告");
  }

  if (input.blockingRiskCount > 0 && !input.approvalGranted) {
    violations.push("重大リスクありでは finalize 不可");
  }

  if (input.approvalRequired && !input.approvalGranted) {
    violations.push("承認が必要なステージで未承認");
  }

  return violations;
}
