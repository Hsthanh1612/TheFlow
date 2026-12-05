import { useState } from 'react';
import { Field } from '../../components/ui';
import { useData } from '../../state/data';
import { useToast } from '../../state/toast';
import { useConfigSave, slug } from './common';
import { unitSchema } from '../../domain/config';
import { membersOf, ROLE, unitAccessChanges } from '../../domain/org';
import { applyAssignments } from '../../services/firebase/rosterRepo';
import type { OrgKind, OrgUnit } from '../../domain/types';

const COLORS = ['#2F6BE0', '#0FB5AE', '#FF6B5E', '#F5A524', '#9B4DFF', '#2FA66A', '#E0559B'];

/** Thiết lập một Ban/Bộ môn qua 3 bước: tên → trưởng → thành viên. Chọn đơn vị có sẵn để sửa trưởng và thành viên. */
export function UnitWizard() {
  const d = useData();
  const cfg = useConfigSave();
  const toast = useToast();
  const people = d.users.filter((u) => u.active);
  const editable = d.units.filter((u) => u.parentId !== null && !u.archived);
  const [target, setTarget] = useState('');
  const existing = editable.find((u) => u.id === target);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<OrgKind>('ban');
  const [head, setHead] = useState('');
  const [mem, setMem] = useState<string[]>([]);
  const [err, setErr] = useState('');

  function choose(id: string) {
    setTarget(id);
    const u = editable.find((x) => x.id === id);
    setErr('');
    if (!u) { setName(''); setHead(''); setMem([]); return; }
    setName(u.name); setKind(u.kind); setHead(u.headId ?? '');
    setMem(membersOf(d.users, u.id).filter((x) => x.uid !== u.headId).map((x) => x.uid));
  }

  async function save() {
    const root = d.units.find((u) => u.parentId === null);
    const id = existing?.id ?? slug(name);
    const unit: OrgUnit = { id, parentId: existing?.parentId ?? root?.id ?? null, name: name.trim(), kind, color: existing?.color ?? COLORS[d.units.length % COLORS.length]!, headId: head || null, archived: false };
    const r = unitSchema.safeParse(unit);
    if (!r.success) return setErr(r.error.issues.map((i) => i.message).join(' '));
    if (!existing && d.units.some((u) => u.id === id)) return setErr('Đã có đơn vị trùng tên.');
    setErr('');
    const units = existing ? d.units.map((u) => (u.id === id ? unit : u)) : [...d.units, unit];
    if (!(await cfg.save('units', unit, existing ?? null, existing ? 'Đã cập nhật đơn vị.' : 'Đã tạo đơn vị.'))) return;
    const changes = unitAccessChanges(d.users, id, head || null, mem);
    if (changes.length > 0) await toast.run(() => applyAssignments(changes, d.roles, units), 'Đã gán vai trò cho trưởng đơn vị và thành viên.');
    if (!existing) { setName(''); setHead(''); setMem([]); }
  }

  const toggle = (uid: string) => setMem(mem.includes(uid) ? mem.filter((x) => x !== uid) : [...mem, uid]);
  const roleHint = d.roles.find((r) => r.key === ROLE.HEAD)?.name ?? 'Trưởng đơn vị';

  return (
    <div className="card col">
      <h3>Thiết lập Ban / Bộ môn</h3>
      <p className="note" style={{ margin: 0 }}>Làm theo 3 bước. Chọn một đơn vị có sẵn bên dưới để sửa trưởng và thành viên của nó.</p>
      <Field label="Đơn vị" htmlFor="uw-target"><select id="uw-target" className="inp" value={target} onChange={(e) => choose(e.target.value)}><option value="">+ Tạo đơn vị mới</option>{editable.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      <div className="step"><strong>1. Tên và loại</strong>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label="Tên" htmlFor="uw-name"><input id="uw-name" className="inp" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Ban Đào tạo" /></Field>
          <Field label="Loại" htmlFor="uw-kind"><select id="uw-kind" className="inp" value={kind} onChange={(e) => setKind(e.target.value as OrgKind)}><option value="ban">Ban</option><option value="bomon">Bộ môn</option><option value="to">Tổ</option></select></Field>
        </div>
      </div>
      <div className="step"><strong>2. {roleHint}</strong>
        <select className="inp" aria-label="Trưởng đơn vị" value={head} onChange={(e) => setHead(e.target.value)}><option value="">— Chưa có —</option>{people.map((u) => <option key={u.uid} value={u.uid}>{u.name}</option>)}</select>
        <span className="note">Trưởng đơn vị giao việc, duyệt và chốt cuối các việc trong đơn vị của mình.</span>
      </div>
      <div className="step"><strong>3. Thành viên</strong>
        {people.length === 0 ? <span className="note">Chưa có ai đăng nhập. Thêm nhân sự ở tab “Nhân sự” trước.</span> : (
          <div className="checks">{people.filter((u) => u.uid !== head).map((u) => <label key={u.uid} className="row"><input type="checkbox" checked={mem.includes(u.uid)} onChange={() => toggle(u.uid)} /> {u.name}</label>)}</div>
        )}
      </div>
      {err && <div className="alert err" role="alert">{err}</div>}
      <div><button className="btn pri" disabled={!name.trim()} onClick={() => void save()}>{existing ? 'Lưu thay đổi' : 'Tạo đơn vị'}</button></div>
    </div>
  );
}
