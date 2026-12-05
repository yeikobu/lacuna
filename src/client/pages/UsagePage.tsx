import { useEffect, useState } from 'react';
import type { UsageResponse } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { ChartTable, ColumnChart, type Column, type Series } from '../components/ColumnChart';
import { PageHead } from '../components/PageHead';
import { useT } from '../i18n';

/** "2026-12-05" as the local midnight of that day, which is what the charts label. */
const localDay = (date: string) => {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d).getTime();
};

/** Uso (task 5.4): how much Lacuna is used, for the administrator. Counts only, nobody's data. */
export function UsagePage({ onUnauthorized }: { onUnauthorized: () => void }) {
  const t = useT();
  const [data, setData] = useState<UsageResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .usage(controller.signal)
      .then(setData)
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error instanceof UnauthorizedError) onUnauthorized();
        else setFailed(true);
      });
    return () => controller.abort();
  }, [onUnauthorized]);

  const activeSeries: Series[] = [{ key: 'active', label: t.usage.activeTitle, className: 's-ok' }];
  const wordSeries: Series[] = [
    { key: 'words', label: t.usage.wordsSeries, className: 's-ok' },
    { key: 'reviews', label: t.usage.reviewsSeries, className: 's-alt' },
  ];
  const active: Column[] = data?.days.map((d) => ({ day: localDay(d.date), values: [d.active] })) ?? [];
  const activity: Column[] = data?.days.map((d) => ({ day: localDay(d.date), values: [d.words, d.reviews] })) ?? [];
  const newUsers = data?.days.reduce((sum, d) => sum + d.newUsers, 0) ?? 0;

  return (
    <>
      <PageHead title={t.routes.uso} sub={t.usage.sub} />
      {failed && <p className="notice">{t.usage.loadFailed}</p>}
      {data && (
        <>
          <section className="figures" aria-label={t.home.summary}>
            <Figure label={t.usage.users} value={t.number(data.totals.users)} />
            <Figure label={t.usage.active7} value={t.number(data.totals.activeLast7Days)} />
            <Figure label={t.usage.words} value={t.number(data.totals.words)} />
            <Figure label={t.usage.reviews} value={t.number(data.totals.reviews)} />
          </section>

          <div className="grid2">
            <section className="card">
              <h2>{t.usage.activeTitle}</h2>
              <p className="sub">
                {t.usage.activeSub} {t.usage.newUsers}: {t.number(newUsers)}.
              </p>
              <div className="chart">
                <ColumnChart
                  columns={active}
                  series={activeSeries}
                  labelEvery={-7}
                  unit={t.usage.activeUnit}
                  ariaLabel={t.usage.activeTitle}
                />
              </div>
              <ChartTable columns={[...active].reverse()} series={activeSeries} />
            </section>
            <section className="card">
              <h2>{t.usage.wordsTitle}</h2>
              <p className="sub">{t.progress.last30}</p>
              <ul className="legend" aria-hidden="true">
                {wordSeries.map((s) => (
                  <li key={s.key}>
                    <span className={`swatch ${s.className}`} />
                    {s.label}
                  </li>
                ))}
              </ul>
              <div className="chart">
                <ColumnChart columns={activity} series={wordSeries} labelEvery={-7} ariaLabel={t.usage.wordsTitle} />
              </div>
              <ChartTable columns={[...activity].reverse()} series={wordSeries} />
            </section>
          </div>
        </>
      )}
    </>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="figure">
      <span className="figure-label">{label}</span>
      <span className="figure-value">{value}</span>
    </div>
  );
}
