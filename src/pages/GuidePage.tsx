import { useState } from 'react';
import { PageHead } from '../components/ui';
import { useAuth } from '../state/auth';
import { GUIDES, guideRoleOf, type GuideRole } from '../domain/guide';

/** Hướng dẫn ngắn theo vai trò; mở sẵn đúng vai trò của người dùng. */
export function GuidePage() {
  const { profile, isAdmin } = useAuth();
  const mine = guideRoleOf(profile?.assignments ?? [], isAdmin);
  const [role, setRole] = useState<GuideRole>(mine);
  const g = GUIDES.find((x) => x.role === role)!;
  return (
    <div className="screen">
      <PageHead title="Hướng dẫn" sub="Chọn vai trò của bạn. Mỗi vai trò chỉ vài bước." />
      <div className="seg" role="group" aria-label="Vai trò" style={{ flexWrap: 'wrap' }}>
        {GUIDES.map((x) => <button key={x.role} type="button" className={role === x.role ? 'on' : ''} aria-pressed={role === x.role} onClick={() => setRole(x.role)}>{x.title.split(' (')[0]}{x.role === mine ? ' · bạn' : ''}</button>)}
      </div>
      <div className="card col">
        <h2 style={{ margin: 0, fontSize: 18 }}>{g.title}</h2>
        <p className="note" style={{ margin: 0 }}>{g.who}</p>
        <ol className="guide">
          {g.steps.map((s) => <li key={s.t}><strong>{s.t}</strong><span>{s.d}</span></li>)}
        </ol>
        {g.tip && <div className="alert info">{g.tip}</div>}
      </div>
    </div>
  );
}
