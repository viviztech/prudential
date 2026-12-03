import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowTestDatabase, workflowTestUrl } from "./helpers/workflow-test-db.mjs";

test("ISO 7101 template is seeded without replacing existing settings", { skip: !workflowTestUrl }, async () => {
  const isolated = await createWorkflowTestDatabase();
  const { sql } = isolated;
  try {
    const { seedHqmsCertificateTemplate } = await import("../db/runtime.ts");
    const [standard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = '7101'`;
    assert.deepEqual(standard, {
      name: "Healthcare Quality Management System (HQMS) - ISO 7101:2023",
      code: "7101", certificate_prefix: "PASHQ", active: 1,
    });
    const [template] = await sql`SELECT standard_label, opening_text, conformity_text FROM certificate_templates WHERE standard_code = '7101'`;
    assert.equal(template.standard_label, "ISO 7101:2023");
    assert.equal(template.opening_text, "This is to certify that the management system of");
    assert.match(template.conformity_text, /Healthcare Quality Management System \(HQMS\)/);

    await sql`UPDATE certifications SET name = 'Existing HQMS', certificate_prefix = 'CUSTOM', active = 0 WHERE code = '7101'`;
    await sql`UPDATE certificate_templates SET standard_label = 'Custom wording', conformity_text = 'Existing text',
      standard_logo_key = 'existing-standard-logo', accreditation_logo_key = 'existing-accreditation' WHERE standard_code = '7101'`;
    await seedHqmsCertificateTemplate();
    const [unchangedStandard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = '7101'`;
    const [unchangedTemplate] = await sql`SELECT standard_label, conformity_text, standard_logo_key, accreditation_logo_key FROM certificate_templates WHERE standard_code = '7101'`;
    assert.deepEqual(unchangedStandard, { name: "Existing HQMS", code: "7101", certificate_prefix: "CUSTOM", active: 0 });
    assert.deepEqual(unchangedTemplate, { standard_label: "Custom wording", conformity_text: "Existing text", standard_logo_key: "existing-standard-logo", accreditation_logo_key: "existing-accreditation" });
    const [counts] = await sql`SELECT (SELECT COUNT(*)::int FROM certificates) AS certificates,
      (SELECT COUNT(*)::int FROM certificate_counters) AS counters`;
    assert.deepEqual(counts, { certificates: 0, counters: 0 });
  } finally {
    await isolated.dispose();
  }
});
