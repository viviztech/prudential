/* eslint-disable @next/next/no-img-element */
import type { CertificateDesignTemplate, CertificateSettings } from "@/db/runtime";
import { CertificateOverflowWarning } from "@/components/certificate-overflow-warning";

export type CertificateDocumentData = {
  company_name: string;
  address: string;
  scope: string;
  certificate_number: string | null;
  issue_date: string | null;
  first_surveillance_date: string | null;
  second_surveillance_date: string | null;
  expiry_date: string | null;
};

function showDate(value: string | null) {
  if (!value) return "Pending issue";
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC",
  });
}

type CertificateDocumentProps = {
  data: CertificateDocumentData;
  template: CertificateDesignTemplate;
  settings: CertificateSettings;
  isFinal: boolean;
  qrCode?: string | null;
  preview?: boolean;
};

function OrnamentalCertificate({ data, template, settings, isFinal, qrCode, preview }: CertificateDocumentProps) {
  const assetVersion = encodeURIComponent(template.updated_at);
  const dense = data.company_name.length + data.address.length + data.scope.length > 450;
  return <><article className={`final-certificate certificate-designed iso9001-certificate${dense ? " iso9001-certificate-dense" : ""}`} aria-label={`${template.standard_label} certificate`}>
    <img className="iso9001-art" src="/iso9001-frame.svg" alt="" aria-hidden="true" />
    {!isFinal ? <div className="draft-watermark">{preview ? "PREVIEW" : "DRAFT"}</div> : null}

    <main className="iso9001-main">
      <h1 dir="auto">{template.heading}</h1>
      <p dir="auto" className="iso9001-intro">{template.opening_text}</p>
      <h2 dir="auto">{data.company_name}</h2>
      <address dir="auto">{data.address}</address>
      <p dir="auto" className="iso9001-intro">{template.conformity_text}</p>
      <h3 dir="auto">{template.standard_label}</h3>
      <section className="iso9001-scope"><span dir="auto">{template.scope_heading}</span><p dir="auto">{data.scope}</p></section>
      <p dir="auto" className="iso9001-clarification">{template.clarification_text}</p>
      <div className="iso9001-number"><span>Certificate number</span><strong>{data.certificate_number ?? "Assigned after final copy print"}</strong></div>
      <dl className="iso9001-dates">
        <div><dt>Issued on</dt><dd>{showDate(data.issue_date)}</dd></div>
        <div><dt>1st surveillance</dt><dd>{showDate(data.first_surveillance_date)}</dd></div>
        <div><dt>2nd surveillance</dt><dd>{showDate(data.second_surveillance_date)}</dd></div>
        <div><dt>Valid till</dt><dd>{showDate(data.expiry_date)}</dd></div>
      </dl>
    </main>

    <aside className="iso9001-rail" aria-label="Certificate marks and verification">
      <div className="iso9001-brand">{settings.logo_key ? <img src="/api/certificate-assets/logo" alt={`${settings.brand_name} logo`} /> : <strong>{settings.brand_name}</strong>}</div>
      {isFinal && qrCode ? <div className="iso9001-qr"><img src={qrCode} alt="QR code to verify this certificate" /><small>Scan to verify</small></div> : null}
      <div className="iso9001-standard-mark">{template.standard_logo_key ? <img src={`/api/certificate-templates/${encodeURIComponent(template.standard_code)}/assets/standard?v=${assetVersion}`} alt={`${template.standard_label} logo`} /> : <strong>{template.standard_label}</strong>}</div>
      <div className="iso9001-signatory">
        {isFinal && settings.signature_key ? <img src="/api/certificate-assets/signature" alt="Authorized signature" /> : <span />}
        <strong>{settings.signatory_name || settings.signatory_title}</strong>
        {settings.signatory_name ? <small>{settings.signatory_title}</small> : null}
      </div>
      {template.accreditation_logo_key ? <img className="iso9001-accreditation" src={`/api/certificate-templates/${encodeURIComponent(template.standard_code)}/assets/accreditation?v=${assetVersion}`} alt="Accreditation logo" /> : null}
    </aside>

    <footer className="iso9001-footer"><strong dir="auto">PRUDENTIAL ASSESSMENT SERVICES LLP</strong><span dir="auto">{settings.office_address}</span><p dir="auto">{template.footer_text}</p></footer>
  </article><CertificateOverflowWarning /></>;
}

export function CertificateDocument({ data, template, settings, isFinal, qrCode, preview = false }: CertificateDocumentProps) {
  return <OrnamentalCertificate data={data} template={template} settings={settings} isFinal={isFinal} qrCode={qrCode} preview={preview} />;
}
