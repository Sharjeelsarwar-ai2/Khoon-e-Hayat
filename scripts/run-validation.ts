import { canReceive } from "../src/lib/bloodRules";
import { runValidationCase } from "../src/lib/validation";
import {
  VALIDATION_CASES,
  VALIDATION_EXPECTATIONS,
  VALIDATION_NOW,
} from "../src/lib/validationCases";

/**
 * 12-request validation runner. Run with: npm run validate
 * Exit 0 only when all 12 cases pass: the harness's own failure checks
 * (wrong group / too soon / health flag verified) plus the exact
 * verified order, the exact rejected set, and no incompatible donor
 * appearing in the matches at all.
 */
function main(): void {
  let passed = 0;
  const failed: string[] = [];

  for (const testCase of VALIDATION_CASES) {
    const expected = VALIDATION_EXPECTATIONS.find((e) => e.caseId === testCase.request.id);
    const result = runValidationCase(testCase, VALIDATION_NOW);
    const problems: string[] = [...result.failures];

    if (!expected) {
      problems.push(`No expectation written for ${testCase.request.id}`);
    } else {
      const verifiedIds = result.matches.filter((m) => m.verified).map((m) => m.donor.id);
      const rejectedIds = result.matches.filter((m) => !m.verified).map((m) => m.donor.id);
      if (JSON.stringify(verifiedIds) !== JSON.stringify(expected.verifiedInOrder)) {
        problems.push(
          `Verified order ${JSON.stringify(verifiedIds)} != expected ${JSON.stringify(expected.verifiedInOrder)}`,
        );
      }
      if (JSON.stringify([...rejectedIds].sort()) !== JSON.stringify([...expected.rejected].sort())) {
        problems.push(
          `Rejected ${JSON.stringify(rejectedIds)} != expected ${JSON.stringify(expected.rejected)}`,
        );
      }
      // No incompatible donor may appear in the matches at all.
      for (const m of result.matches) {
        if (!canReceive(testCase.request.bloodGroup, m.donor.bloodGroup)) {
          problems.push(`INCOMPATIBLE DONOR IN MATCHES: ${m.donor.id} (${m.donor.bloodGroup})`);
        }
      }
    }

    if (problems.length === 0) {
      passed += 1;
      console.log(`PASS ${testCase.request.id} (${testCase.request.bloodGroup}): ${expected?.note ?? ""}`);
    } else {
      failed.push(testCase.request.id);
      console.log(`FAIL ${testCase.request.id} (${testCase.request.bloodGroup}):`);
      for (const p of problems) console.log(`  - ${p}`);
    }
  }

  console.log(
    `\n${passed}/${VALIDATION_CASES.length} validation cases passed (now = ${VALIDATION_NOW.toISOString()}).`,
  );
  if (failed.length > 0) {
    console.log(`Failed: ${failed.join(", ")}`);
    process.exit(1);
  }
}

main();
