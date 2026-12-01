"use client";

import { useEffect, useRef, useState } from "react";

/** Warn outside the exported certificate when its fixed A4 layout cannot contain the supplied text. */
export function CertificateOverflowWarning() {
  const warningRef = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const page = warningRef.current?.previousElementSibling;
    const main = page?.querySelector(".iso9001-main");
    const footer = page?.querySelector(".iso9001-footer");
    const rail = page?.querySelector(".iso9001-rail");
    if (!page || !main || !footer || !rail) return;

    let active = true;
    const measure = () => {
      if (!active) return;
      const pageBounds = page.getBoundingClientRect();
      const mainBounds = main.getBoundingClientRect();
      const footerBounds = footer.getBoundingClientRect();
      const railBounds = rail.getBoundingClientRect();
      setOverflow(mainBounds.bottom > footerBounds.top || footerBounds.bottom > pageBounds.bottom || footerBounds.top < pageBounds.top || railBounds.bottom > footerBounds.top);
    };
    const observer = new ResizeObserver(measure);
    [page, main, footer, rail].forEach((element) => observer.observe(element));
    window.addEventListener("resize", measure);
    void document.fonts.ready.then(measure);
    measure();
    return () => {
      active = false;
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return <div ref={warningRef} className="certificate-overflow-warning" role="status">{overflow ? "The certificate content does not fit on one A4 page. Shorten the content before final output." : null}</div>;
}
