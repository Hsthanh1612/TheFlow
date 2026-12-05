import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './ui';
import { Logo } from './Logo';
import { useAuth } from '../state/auth';
import { GUIDES, guideRoleOf } from '../domain/guide';

const key = (uid: string) => `khoa.welcome.${uid}`;
const seen = (uid: string): boolean => { try { return localStorage.getItem(key(uid)) === '1' || localStorage.getItem('khoa.welcome.off') === '1'; } catch { return false; } };

/** Hộp chào lần đăng nhập đầu tiên (theo từng tài khoản, trên máy này): vai trò của bạn và những việc cần làm trước. */
export function Welcome() {
  const { profile, isAdmin } = useAuth();
  const nav = useNavigate();
  const uid = profile?.uid ?? '';
  const [open, setOpen] = useState(() => (uid ? !seen(uid) : false));
  if (!profile || !open) return null;
  const g = GUIDES.find((x) => x.role === guideRoleOf(profile.assignments, isAdmin))!;
  function close(toGuide = false) {
    try { localStorage.setItem(key(uid), '1'); } catch { /* bỏ qua */ }
    setOpen(false);
    if (toGuide) nav('/guide');
  }
  return (
    <Modal open title={`Chào ${profile.name}`} onClose={() => close()}>
      <div className="col">
        <div className="row"><Logo size={40} /><div><strong>{g.title}</strong><div className="note">{g.who}</div></div></div>
        <ol className="guide">{g.steps.slice(0, 3).map((s) => <li key={s.t}><strong>{s.t}</strong><span>{s.d}</span></li>)}</ol>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn" onClick={() => close(true)}>Xem hướng dẫn đầy đủ</button>
          <button className="btn pri" onClick={() => close()}>Đã hiểu</button>
        </div>
      </div>
    </Modal>
  );
}
