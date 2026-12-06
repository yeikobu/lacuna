import { useEffect, useState } from 'react';
import type { MeResponse, StatsResponse, WordView } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { ActivityCard } from '../components/Activity';
import { CopyPhrase } from '../components/CopyPhrase';
import { Icon } from '../components/Icon';
import { PageHead } from '../components/PageHead';
import { useT } from '../i18n';
import { Link } from '../lib/router';
import { PRACTICE_PHRASE, type Derived } from '../lib/stats';
import { assistantUrl } from '../../shared/assistants';

const CHIPS = 8;

interface Props {
  me: MeResponse;
  stats: StatsResponse;
  derived: Derived;
  onUnauthorized: () => void;
  onPermissionHelp: () => void;
}

/** Inicio: what to practise today first, the figures small underneath, the latest words last. */
export function HomePage({ me, stats, derived, onUnauthorized, onPermissionHelp }: Props) {
  const t = useT();
  const { counts } = stats;
  const [dueWords, setDueWords] = useState<WordView[] | null>(null);
  const [latest, setLatest] = useState<WordView[] | null>(null);

  useEffect(() => {
    if (counts.total === 0) return;
    const controller = new AbortController();
    Promise.all([api.words('', 'due', controller.signal), api.words('', '', controller.signal)])
      .then(([due, all]) => {
        setDueWords(due.words);
        setLatest([...all.words].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5));
      })
      .catch((error) => {
        if (error instanceof UnauthorizedError) onUnauthorized();
        // Otherwise the counts above still say what matters; the lists stay out.
      });
    return () => controller.abort();
  }, [counts.total, counts.due_now, onUnauthorized]);

  const firstName = me.name?.split(' ')[0];
  const notConnected = me.assistants.length === 0 && counts.total === 0;
  // Connected but nothing saved: most likely the permission was never approved (it can't be by voice).
  const savesBlocked = me.assistants.length > 0 && counts.total === 0;
  // The assistant to name, when there is just one; and a button to open each one Lacuna knows (task 4.8).
  const onlyAssistant = me.assistants.length === 1 ? me.assistants[0]!.name : null;
  const openable = me.assistants.flatMap((a) => {
    const url = assistantUrl(a.name);
    return url ? [{ name: a.name, url }] : [];
  });

  return (
    <>
      <PageHead title={t.routes.inicio} sub={firstName ? t.home.hello(firstName) : undefined} />

      {notConnected && (
        <section className="card start">
          <span className="piece piece-lg" aria-hidden="true" />
          <div>
            <h2>{t.home.startTitle}</h2>
            <p>{t.home.startText}</p>
          </div>
          <Link to="conectar" className="button">
            {t.home.startButton}
          </Link>
        </section>
      )}

      {savesBlocked && (
        <section className="card alert" role="status">
          <div>
            <h2>{t.home.blockedTitle(onlyAssistant)}</h2>
            <p>{t.home.blockedText}</p>
          </div>
          <button onClick={onPermissionHelp}>{t.home.blockedButton}</button>
        </section>
      )}

      {counts.total > 0 && (
        <section className="card today" aria-labelledby="today-title">
          <h2 id="today-title" className="today-title">
            <span className="piece" aria-hidden="true" />
            {counts.due_now > 0 ? t.home.dueTitle(counts.due_now) : t.home.nothingDue}
          </h2>
          {counts.due_now > 0 ? (
            dueWords && dueWords.length > 0 && (
              <ul className="chips" aria-label={t.home.dueList}>
                {dueWords.slice(0, CHIPS).map((w) => (
                  <li key={w.id}>{w.term}</li>
                ))}
                {dueWords.length > CHIPS && (
                  <li className="chip-more">
                    <Link to="palabras" search="?estado=due">
                      {t.home.more(dueWords.length - CHIPS)}
                    </Link>
                  </li>
                )}
              </ul>
            )
          ) : (
            <p className="today-note">
              {derived.nextDue ? t.home.nextDue(t.relative(stats.now, derived.nextDue)) : t.home.noUpcoming}
              {counts.new > 0 && t.home.newWaiting(counts.new)}
            </p>
          )}
          <div className="say">
            <div>
              <p>{t.home.say(PRACTICE_PHRASE)}</p>
              <p className="say-tip">{t.home.voiceTip}</p>
            </div>
            <div className="say-actions">
              <CopyPhrase />
              {openable.map((a) => (
                <a key={a.name} className="button-secondary" href={a.url} target="_blank" rel="noreferrer">
                  {t.home.open(a.name)}
                  <Icon name="external" size={16} />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="figures" aria-label={t.home.summary}>
        <Figure label={t.home.saved} value={t.number(counts.total)} />
        <Figure label={t.home.reviewsToday} value={t.number(derived.today)} />
        <Figure label={t.home.rate} value={derived.rate === null ? '–' : t.percent(derived.rate)} />
        <Figure label={t.home.learned} value={t.number(counts.review)} />
      </section>

      {counts.total > 0 && <ActivityCard derived={derived} />}

      {latest && latest.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>{t.home.latest}</h2>
            <Link to="palabras" className="text-link">
              {t.home.seeAll}
            </Link>
          </div>
          <ul className="recent">
            {latest.map((w) => (
              <li key={w.id}>
                <span className="term">{w.term}</span>
                <span className="recent-meaning">{w.translation ?? w.meaning}</span>
                <span className="recent-when">{t.ago(stats.now, w.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="figure">
      <span className="figure-label">{label}</span>
      <span className="figure-value">{value}</span>
    </div>
  );
}
