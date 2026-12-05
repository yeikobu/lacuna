import { useT } from '../i18n';

/** The privacy policy and the terms (task 5.2), in the interface language. */
export function LegalLinks() {
  const t = useT();
  return (
    <>
      <a href={t.legal.privacyPath}>{t.legal.privacy}</a> · <a href={t.legal.termsPath}>{t.legal.terms}</a>
    </>
  );
}

/** "By getting started you accept the terms of use and the privacy policy", with both linked. */
export function LegalAccept() {
  const t = useT();
  return (
    <p className="legal-note">
      {t.legal.accept(<a href={t.legal.termsPath}>{t.legal.termsLink}</a>, <a href={t.legal.privacyPath}>{t.legal.privacyLink}</a>)}
    </p>
  );
}
