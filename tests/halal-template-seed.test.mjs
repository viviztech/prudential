import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowTestDatabase, workflowTestUrl } from "./helpers/workflow-test-db.mjs";

test("HALAL template is created once without changing existing settings", { skip: !workflowTestUrl }, async () => {
  const isolated = await createWorkflowTestDatabase();
  const { sql } = isolated;
  try {
    const { seedHalalCertificateTemplate } = await import("../db/runtime.ts");
    const [standard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = 'HALAL'`;
    assert.deepEqual(standard, { name: "HALAL", code: "HALAL", certificate_prefix: "PASHAL", active: 1 });
    const [template] = await sql`SELECT standard_label, opening_text, conformity_text FROM certificate_templates WHERE standard_code = 'HALAL'`;
    assert.equal(template.standard_label, "HALAL");
    assert.equal(template.opening_text, "This is to certify that");
    assert.match(template.conformity_text, /HALAL certification/);

    await sql`UPDATE certifications SET name = 'Existing HALAL', certificate_prefix = 'CUSTOM', active = 0 WHERE code = 'HALAL'`;
    await sql`UPDATE certificate_templates SET standard_label = 'Custom wording', conformity_text = 'Existing text' WHERE standard_code = 'HALAL'`;
    await seedHalalCertificateTemplate();
    const [unchangedStandard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = 'HALAL'`;
    const [unchangedTemplate] = await sql`SELECT standard_label, conformity_text FROM certificate_templates WHERE standard_code = 'HALAL'`;
    assert.deepEqual(unchangedStandard, { name: "Existing HALAL", code: "HALAL", certificate_prefix: "CUSTOM", active: 0 });
    assert.deepEqual(unchangedTemplate, { standard_label: "Custom wording", conformity_text: "Existing text" });
    const [counts] = await sql`SELECT (SELECT COUNT(*)::int FROM certificates) AS certificates,
      (SELECT COUNT(*)::int FROM certificate_counters) AS counters`;
    assert.deepEqual(counts, { certificates: 0, counters: 0 });
  } finally {
    await isolated.dispose();
  }
});
