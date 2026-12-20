import type { ChallengeValidation } from "./challenge";

export function ValidationRanges({ ranges }: ChallengeValidation) {
  return (
    <p className="text-sm text-muted">
      Validation ranges:{" "}
      <span className="ml-1 font-mono text-heading">{ranges?.join(", ") || "Entire workbook"}</span>
    </p>
  );
}
