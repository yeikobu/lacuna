import { useEffect, useState } from 'react';
import type { MeResponse, StatsResponse, WordView } from '../../shared/types';
import { api, UnauthorizedError } from '../api';
import { ActivityCard } from '../components/Activity';
import { CopyPhrase } from '../components/CopyPhrase';
import { Icon } from '../components/Icon';
import { PageHead } from '../components/PageHead';
import { ago, plural, relative } from '../lib/days';
import { Link } from '../lib/router';
import { PRACTICE_PHRASE, type Derived } from '../lib/stats';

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
  const notConnected = !me.claude.connected && counts.total === 0;
  // Connected but nothing saved: most likely the permission was never approved (it can't be by voice).
  const savesBlocked = me.claude.connected && counts.total === 0;

  return (
    <>
      <PageHead title="Inicio" sub={firstName ? `Hola, ${firstName}.` : undefined} />

      {notConnected && (
        <section className="card start">
          <span className="piece piece-lg" aria-hidden="true" />
          <div>
            <h2>Conecta Lacuna a Claude</h2>
            <p>
              Es el primer paso y se hace una sola vez. Después, cuando hables con Claude, guardará aquí las palabras que te
              falten.
            </p>
          </div>
          <Link to="conectar" className="button">
            Ver cómo conectarlo
          </Link>
        </section>
      )}

      {savesBlocked && (
        <section className="card alert" role="status">
          <div>
            <h2>Claude está conectado, pero aún no ha guardado ninguna palabra</h2>
            <p>
              Si se lo pediste y no aparece nada, lo más probable son los permisos: en modo voz hay que aprobarlos tocando el aviso
              en la pantalla, o dejar Lacuna en «Always allow».
            </p>
          </div>
          <button onClick={onPermissionHelp}>Ver cómo dar el permiso</button>
        </section>
      )}

      {counts.total > 0 && (
        <section className="card today" aria-labelledby="today-title">
          <h2 id="today-title" className="today-title">
            <span className="piece" aria-hidden="true" />
            {counts.due_now > 0 ? `${plural(counts.due_now, 'palabra', 'palabras')} para repasar hoy` : 'Nada que repasar ahora'}
          </h2>
          {counts.due_now > 0 ? (
            dueWords && dueWords.length > 0 && (
              <ul className="chips" aria-label="Palabras para repasar">
                {dueWords.slice(0, CHIPS).map((w) => (
                  <li key={w.id}>{w.term}</li>
                ))}
                {dueWords.length > CHIPS && (
                  <li className="chip-more">
                    <Link to="palabras" search="?estado=due">
                      {`y ${dueWords.length - CHIPS} más`}
                    </Link>
                  </li>
                )}
              </ul>
            )
          ) : (
            <p className="today-note">
              {derived.nextDue ? `El próximo repaso toca ${relative(stats.now, derived.nextDue)}.` : 'No hay repasos en los próximos días.'}
              {counts.new > 0 && ` Tienes ${plural(counts.new, 'palabra nueva', 'palabras nuevas')} por estrenar.`}
            </p>
          )}
          <div className="say">
            <p>
              Abre Claude y dile <q lang="en">{PRACTICE_PHRASE}</q>
            </p>
            <div className="say-actions">
              <CopyPhrase />
              <a className="button-secondary" href="https://claude.ai/new" target="_blank" rel="noreferrer">
                Abrir Claude
                <Icon name="external" size={16} />
              </a>
            </div>
          </div>
        </section>
      )}

      <section className="figures" aria-label="Resumen">
        <Figure label="Guardadas" value={counts.total.toLocaleString('es')} />
        <Figure label="Repasos hoy" value={derived.today} />
        <Figure label="Acierto, 30 días" value={derived.rate === null ? '–' : `${derived.rate} %`} />
        <Figure label="Consolidadas" value={counts.review} />
      </section>

      {counts.total > 0 && <ActivityCard derived={derived} />}

      {latest && latest.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Últimas guardadas</h2>
            <Link to="palabras" className="text-link">
              Ver todas
            </Link>
          </div>
          <ul className="recent">
            {latest.map((w) => (
              <li key={w.id}>
                <span className="term">{w.term}</span>
                <span className="recent-meaning">{w.translation ?? w.meaning}</span>
                <span className="recent-when">{ago(stats.now, w.createdAt)}</span>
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
