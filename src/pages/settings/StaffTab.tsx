import { useMemo, useState } from 'react';
import { Field } from '../../components/ui';
import { useAuth } from '../../state/auth';
import { useData } from '../../state/data';
import { useToast } from '../../state/toast';
import { parseRosterLines, ROLE } from '../../domain/org';
import { removeRoster, saveRoster } from '../../services/firebase/rosterRepo';

const PICK = [ROLE.MEMBER, ROLE.HEAD, ROLE.CLERK, ROLE.DEAN];

/** Nhân sự: dán danh sách email trường cấp kèm đơn vị và vai trò. Ai đăng nhập bằng Google đúng email sẽ tự nhận vai trò. */
export function StaffTab() {
  const d = useData();
  const { profile } = useAuth();
  const toast = useToast();
  const live = d.units.filter((u) => !u.archived);
  const [text, setText] = useState('');
  const [unitId, setUnitId] = useState(live.find((u) => u.parentId !== null)?.id ?? live[0]?.id ?? '');
  const [roleKey, setRoleKey] = useState<string>(ROLE.MEMBER);
  const parsed = useMemo(() => parseRosterLines(text), [text]);
  const roleName = (k: string) => d.roles.find((r) => r.key === k)?.name ?? k;
  const joined = (email: string) => d.users.some((u) => u.email.toLowerCase() === email && u.active);

  async function add() {
    if (!profile || parsed.rows.length === 0) return;
    const r = await toast.run(() => saveRoster(parsed.rows.map((x) => ({ ...x, unitId, roleKey })), d.users, d.roles, d.units, profile.uid), `Đã thêm ${parsed.rows.length} người vào danh sách.`);
    if (r.ok) setText('');
  }

  return (
    <div className="col">
      <div className="card col">
        <h3>Thêm nhân sự</h3>
        <p className="note" style={{ margin: 0 }}>Dán danh sách từ Excel: mỗi dòng một người, gồm <strong>email trường cấp</strong> và họ tên (cách nhau bằng dấu phẩy hoặc Tab). Khi họ bấm “Đăng nhập bằng Google” bằng đúng email này, họ tự có đơn vị và vai trò bạn chọn — không cần duyệt từng người.</p>
        <Field label="Danh sách (email, họ tên)" htmlFor="st-text"><textarea id="st-text" className="inp" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={'nguyenvana@truong.edu.vn, Nguyễn Văn A\ntranthib@truong.edu.vn, Trần Thị B'} /></Field>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label="Đơn vị" htmlFor="st-unit"><select id="st-unit" className="inp" value={unitId} onChange={(e) => setUnitId(e.target.value)}>{live.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Vai trò" htmlFor="st-role"><select id="st-role" className="inp" value={roleKey} onChange={(e) => setRoleKey(e.target.value)}>{PICK.map((k) => <option key={k} value={k}>{roleName(k)}</option>)}</select></Field>
          <button className="btn pri" disabled={parsed.rows.length === 0 || !unitId} onClick={() => void add()}>Thêm {parsed.rows.length || ''} người</button>
        </div>
        {parsed.errors.length > 0 && <div className="alert warn" role="status">{parsed.errors.slice(0, 5).join(' ')}</div>}
      </div>
      <div className="card">
        <h3>Danh sách đã soạn ({d.roster.length})</h3>
        {d.roster.length === 0 ? <div className="empty">Chưa có ai. Thêm danh sách ở trên.</div> : (
          <div className="scroll"><table className="tbl">
            <thead><tr><th scope="col">Họ tên</th><th scope="col">Email</th><th scope="col">Đơn vị · vai trò</th><th scope="col">Trạng thái</th><th scope="col" /></tr></thead>
            <tbody>{[...d.roster].sort((a, b) => a.name.localeCompare(b.name, 'vi')).map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td><td>{r.email}</td>
                <td>{r.assignments.map((a) => `${d.unitById(a.unitId)?.name ?? a.unitId} · ${roleName(a.roleKey)}`).join('; ') || '—'}</td>
                <td><span className={`b ${joined(r.email) ? 'done' : 'rev'}`}>{joined(r.email) ? 'Đã đăng nhập' : 'Chưa đăng nhập'}</span></td>
                <td><button className="btn sm danger" onClick={() => void toast.run(() => removeRoster(r.email), 'Đã bỏ khỏi danh sách.')}>Bỏ</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <p className="note">Bỏ khỏi danh sách chỉ chặn người chưa đăng nhập. Người đã có tài khoản được thu quyền ở tab “Người dùng” (bỏ kích hoạt).</p>
      </div>
    </div>
  );
}
