import { useT } from '../i18n';
import { Link } from '../lib/router';

/** The L mark and the wordmark, as on the landing (.brand in src/client/brand.css). Inside the app it goes to Inicio
    like any section; with an address, it is a plain link there. */
export function Brand({ href }: { href?: string }) {
  const t = useT();
  const mark = (
    <>
      <img src="/favicon.svg" alt="" width={28} height={28} />
      Lacuna
    </>
  );
  return href ? (
    <a className="brand" href={href} aria-label={t.common.brandHome}>
      {mark}
    </a>
  ) : (
    <Link to="inicio" className="brand" label={t.common.brandHome}>
      {mark}
    </Link>
  );
}
