import { useState } from 'react';
import { Field } from '../../components/ui';
import { useData } from '../../state/data';
import { useToast } from '../../state/toast';
import { addAssignment, grantsOf, removeAssignment, ROLE } from '../../domain/org';
import { applyAssignments } from '../../services/firebase/rosterRepo';

const KIND = [
  { key: ROLE.GRANT_ASSIGN, label: 'Giao việc', hint: 'Được tạo và giao việc trong phạm vi đã chọn.' },
  { key: ROLE.GRANT_APPROVE, label: 'Duyệt việc', hint: 'Được duyệt, trả lại và gia hạn việc trong phạm vi đã chọn.' },
];

/** Ủy quyền: Chủ nhiệm khoa cấp (hoặc thu hồi) quyền giao việc / duyệt việc cho một thành viên theo đơn vị. */
export function DelegationTab() {
  const d = useData();
  const toast = useToast();
  const live = d.units.filter((u) => !u.archived);
  const people = d.users.filter((u) => u.active);
  const [uid, setUid] = useState('');
  const [kinds, setKinds] = useState<string[]>([ROLE.GRANT_APPROVE]);
  const [unitId, setUnitId] = useState(live[0]?.id ?? '');
  const grants = grantsOf(d.users);

  async function give() {
    const u = d.userById(uid);
    if (!u || kinds.length === 0) return;
    let a = u.assignments;
    for (const k of kinds) a = addAssignment(a, k, unitId);
    await toast.run(() => applyAssignments([{ uid, assignments: a }], d.roles, d.units), 'Đã ủy quyền.');
  }
  async function revoke(g: { uid: string; roleKey: string; unitId: string }) {
    const u = d.userById(g.uid);
    if (!u) return;
    await toast.run(() => applyAssignments([{ uid: g.uid, assignments: removeAssignment(u.assignments, g.roleKey, g.unitId) }], d.roles, d.units), 'Đã thu hồi.');
  }
  const label = (k: string) => KIND.find((x) => x.key === k)?.label ?? k;

  return (
    <div className="col">
      <div className="card col">
        <h3>Ủy quyền cho thành viên</h3>
        <p className="note" style={{ margin: 0 }}>Chọn người nhận, quyền muốn giao và phạm vi (cả Khoa hoặc một bộ môn/ban). Quyền có hiệu lực ngay và thu hồi được bất cứ lúc nào. Người được ủy quyền không được ủy quyền tiếp.</p>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label="Người nhận" htmlFor="dg-user"><select id="dg-user" className="inp" value={uid} onChange={(e) => setUid(e.target.value)}><option value="">— Chọn —</option>{people.map((u) => <option key={u.uid} value={u.uid}>{u.name}</option>)}</select></Field>
          <Field label="Phạm vi" htmlFor="dg-unit"><select id="dg-unit" className="inp" value={unitId} onChange={(e) => setUnitId(e.target.value)}>{live.map((u) => <option key={u.id} value={u.id}>{u.parentId === null ? 'Toàn Khoa' : u.name}</option>)}</select></Field>
        </div>
        <div className="row" role="group" aria-label="Quyền ủy quyền">
          {KIND.map((k) => (
            <label key={k.key} className="row" title={k.hint}><input type="checkbox" checked={kinds.includes(k.key)} onChange={(e) => setKinds(e.target.checked ? [...kinds, k.key] : kinds.filter((x) => x !== k.key))} /> {k.label}</label>
          ))}
        </div>
        <div><button className="btn pri" disabled={!uid || kinds.length === 0 || !unitId} onClick={() => void give()}>Ủy quyền</button></div>
      </div>
      <div className="card">
        <h3>Đang ủy quyền ({grants.length})</h3>
        {grants.length === 0 ? <div className="empty">Chưa ủy quyền cho ai.</div> : (
          <div className="scroll"><table className="tbl">
            <thead><tr><th scope="col">Người nhận</th><th scope="col">Quyền</th><th scope="col">Phạm vi</th><th scope="col" /></tr></thead>
            <tbody>{grants.map((g) => (
              <tr key={`${g.uid}-${g.roleKey}-${g.unitId}`}>
                <td>{d.userName(g.uid)}</td><td>{label(g.roleKey)}</td>
                <td>{d.unitById(g.unitId)?.parentId === null ? 'Toàn Khoa' : d.unitById(g.unitId)?.name ?? g.unitId}</td>
                <td><button className="btn sm danger" onClick={() => void revoke(g)}>Thu hồi</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
