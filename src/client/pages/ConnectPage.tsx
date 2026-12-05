import type { MeResponse } from '../../shared/types';
import { ConnectGuide } from '../components/ConnectGuide';
import { PageHead } from '../components/PageHead';
import { useT } from '../i18n';

/** Conectar Claude: the step-by-step guide (task 4.4), as its own section. */
export function ConnectPage({ me, focusPermission }: { me: MeResponse; focusPermission: boolean }) {
  const t = useT();
  return (
    <>
      <PageHead title={t.routes.conectar} sub={t.connect.sub} />
      <section className="card">
        <ConnectGuide me={me} focusPermission={focusPermission} />
      </section>
    </>
  );
}
