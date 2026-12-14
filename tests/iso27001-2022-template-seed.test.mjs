import assert from "node:assert/strict";
import test from "node:test";
import { createWorkflowTestDatabase, workflowTestUrl } from "./helpers/workflow-test-db.mjs";

test("ISO 27001:2022 is seeded separately and preserves existing settings", { skip: !workflowTestUrl }, async () => {
  const isolated = await createWorkflowTestDatabase();
  const { sql } = isolated;
  try {
    const { seedIso27001_2022CertificateTemplate } = await import("../db/runtime.ts");
    const { database } = await import("../db/postgres.ts");
    const { allocateCertificateNumber } = await import("../lib/certificate-numbering.ts");
    const [standard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = '27001-2022'`;
    assert.deepEqual(standard, { name: "ISO 27001:2022", code: "27001-2022", certificate_prefix: "PASIS22", active: 1 });
    const [template] = await sql`SELECT standard_label, opening_text, conformity_text FROM certificate_templates WHERE standard_code = '27001-2022'`;
    assert.deepEqual(template, {
      standard_label: "ISO 27001:2022",
      opening_text: "This is to certify that the management system of",
      conformity_text: "has been assessed and found to conform to the requirements of",
    });
    const [legacy] = await sql`SELECT name, certificate_prefix FROM certifications WHERE code = '27001'`;
    assert.deepEqual(legacy, { name: "ISO 27000", certificate_prefix: "PASIS" });

    await sql`UPDATE certifications SET name = 'Existing 2022', certificate_prefix = 'CUSTOM', active = 0 WHERE code = '27001-2022'`;
    await sql`UPDATE certificate_templates SET standard_label = 'Custom wording', conformity_text = 'Existing text',
      standard_logo_key = 'existing-standard-logo', accreditation_logo_key = 'existing-accreditation' WHERE standard_code = '27001-2022'`;
    await seedIso27001_2022CertificateTemplate();
    const [unchangedStandard] = await sql`SELECT name, code, certificate_prefix, active FROM certifications WHERE code = '27001-2022'`;
    const [unchangedTemplate] = await sql`SELECT standard_label, conformity_text, standard_logo_key, accreditation_logo_key FROM certificate_templates WHERE standard_code = '27001-2022'`;
    assert.deepEqual(unchangedStandard, { name: "Existing 2022", code: "27001-2022", certificate_prefix: "CUSTOM", active: 0 });
    assert.deepEqual(unchangedTemplate, { standard_label: "Custom wording", conformity_text: "Existing text", standard_logo_key: "existing-standard-logo", accreditation_logo_key: "existing-accreditation" });
    const [counts] = await sql`SELECT (SELECT COUNT(*)::int FROM certificates) AS certificates,
      (SELECT COUNT(*)::int FROM certificate_counters) AS counters`;
    assert.deepEqual(counts, { certificates: 0, counters: 0 });

    assert.equal(await allocateCertificateNumber(database, { certification_code: "27001-2022", certificate_prefix: "PASIS22" }, "2026-12-14"), "PASIS2226120001");
    assert.equal(await allocateCertificateNumber(database, { certification_code: "27001", certificate_prefix: "PASIS" }, "2026-12-14"), "PASIS26120001");
    const counters = await sql`SELECT counter_key FROM certificate_counters ORDER BY counter_key`;
    assert.deepEqual(counters.map((row) => row.counter_key), ["certificate-number:PASIS222612", "certificate-number:PASIS2612"]);
  } finally {
    await isolated.dispose();
  }
});
