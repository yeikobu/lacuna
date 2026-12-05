import { useT } from '../i18n';

/** The L mark and the wordmark, as on the landing (.brand in src/client/brand.css). */
export function Brand({ href = '/app/' }: { href?: string }) {
  const t = useT();
  return (
    <a className="brand" href={href} aria-label={t.common.brandHome}>
      <img src="/favicon.svg" alt="" width={28} height={28} />
      Lacuna
    </a>
  );
}
