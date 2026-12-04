/** The L mark and the wordmark, as on the landing (.brand in src/client/brand.css). */
export function Brand({ href = '/app/' }: { href?: string }) {
  return (
    <a className="brand" href={href} aria-label="Lacuna, inicio">
      <img src="/favicon.svg" alt="" width={28} height={28} />
      Lacuna
    </a>
  );
}
