import type { MeResponse } from '../../shared/types';
import { ConnectGuide } from '../components/ConnectGuide';
import { PageHead } from '../components/PageHead';

/** Conectar Claude: the step-by-step guide (task 4.4), as its own section. */
export function ConnectPage({ me, focusPermission }: { me: MeResponse; focusPermission: boolean }) {
  return (
    <>
      <PageHead title="Conectar Claude" sub="Añade Lacuna a Claude como conector para que guarde y repase tus palabras." />
      <section className="card">
        <ConnectGuide me={me} focusPermission={focusPermission} />
      </section>
    </>
  );
}
