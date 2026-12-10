import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowTestDatabase, workflowTestUrl } from "./helpers/workflow-test-db.mjs";

test("FSSC 22000 template is seeded without replacing existing settings", { skip: !workflowTestUrl }, async () => {
  const isolated = await createWorkflowTestDatabase();
  const { sql } = isolated;
  try {
    const { seedFsscCertificateTemplate } = await import("../db/runtime.ts");
    const [standard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = 'FSSC22000'`;
    assert.deepEqual(standard, { name: "FSSC 22000", code: "FSSC22000", certificate_prefix: "PASFSSC", active: 1 });
    const [template] = await sql`SELECT standard_label, opening_text, conformity_text FROM certificate_templates WHERE standard_code = 'FSSC22000'`;
    assert.equal(template.standard_label, "FSSC 22000");
    assert.equal(template.opening_text, "This is to certify that the management system of");
    assert.equal(template.conformity_text, "has been assessed and found to conform to the requirements of");
    const [iso] = await sql`SELECT certificate_prefix FROM certifications WHERE code = '22000'`;
    assert.equal(iso.certificate_prefix, "PASFS");

    await sql`UPDATE certifications SET name = 'Existing FSSC', certificate_prefix = 'CUSTOM', active = 0 WHERE code = 'FSSC22000'`;
    await sql`UPDATE certificate_templates SET standard_label = 'Custom wording', conformity_text = 'Existing text',
      standard_logo_key = 'existing-standard-logo', accreditation_logo_key = 'existing-accreditation' WHERE standard_code = 'FSSC22000'`;
    await seedFsscCertificateTemplate();
    const [unchangedStandard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = 'FSSC22000'`;
    const [unchangedTemplate] = await sql`SELECT standard_label, conformity_text, standard_logo_key, accreditation_logo_key FROM certificate_templates WHERE standard_code = 'FSSC22000'`;
    assert.deepEqual(unchangedStandard, { name: 'Existing FSSC', code: 'FSSC22000', certificate_prefix: 'CUSTOM', active: 0 });
    assert.deepEqual(unchangedTemplate, { standard_label: 'Custom wording', conformity_text: 'Existing text', standard_logo_key: 'existing-standard-logo', accreditation_logo_key: 'existing-accreditation' });
    const [counts] = await sql`SELECT (SELECT COUNT(*)::int FROM certificates) AS certificates,
      (SELECT COUNT(*)::int FROM certificate_counters) AS counters`;
    assert.deepEqual(counts, { certificates: 0, counters: 0 });
  } finally {
    await isolated.dispose();
  }
});
