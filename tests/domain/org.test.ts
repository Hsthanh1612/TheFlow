import { describe, expect, it } from 'vitest';
import { MODEL_ROLES, ROLE, grantsOf, makeRoster, membersOf, parseRosterLines, rolesUpgrade, unitAccessChanges } from '../../src/domain/org';
import type { OrgUnit, UserProfile } from '../../src/domain/types';

const units: OrgUnit[] = [
  { id: 'khoa', parentId: null, name: 'Khoa', kind: 'khoa', color: '#000', headId: null, archived: false },
  { id: 'ban_dt', parentId: 'khoa', name: 'Ban Đào tạo', kind: 'ban', color: '#000', headId: null, archived: false },
];
const user = (uid: string, unitId: string | null, assignments: UserProfile['assignments'] = []): UserProfile => ({ uid, name: uid, email: `${uid}@x.vn`, active: true, unitId, assignments, scopes: {}, createdAt: '' });

describe('rolesUpgrade', () => {
  it('trả về đủ vai trò khi cấu hình trống, rỗng khi đã khớp', () => {
    expect(rolesUpgrade([]).length).toBe(MODEL_ROLES.length);
    expect(rolesUpgrade(MODEL_ROLES)).toEqual([]);
  });
  it('phát hiện vai trò cũ khác tên hoặc quyền', () => {
    const old = MODEL_ROLES.map((r) => (r.key === ROLE.DEAN ? { ...r, name: 'Trưởng khoa', permissions: r.permissions.filter((p) => p !== 'user.manage') } : r));
    expect(rolesUpgrade(old).map((r) => r.key)).toEqual([ROLE.DEAN]);
  });
});

describe('parseRosterLines', () => {
  it('đọc email, họ tên; chấp nhận Tab/chấm phẩy và thứ tự ngược', () => {
    const r = parseRosterLines('A@Truong.edu.vn, Nguyễn A\nTrần B\tb@truong.edu.vn\n\nc@truong.edu.vn');
    expect(r.errors).toEqual([]);
    expect(r.rows).toEqual([{ email: 'a@truong.edu.vn', name: 'Nguyễn A' }, { email: 'b@truong.edu.vn', name: 'Trần B' }, { email: 'c@truong.edu.vn', name: 'c' }]);
  });
  it('báo dòng sai và email lặp', () => {
    const r = parseRosterLines('khong-email, X\na@x.vn\nA@x.vn');
    expect(r.rows).toHaveLength(1);
    expect(r.errors).toHaveLength(2);
  });
});

describe('unitAccessChanges', () => {
  it('đặt trưởng ban mới, gỡ trưởng cũ, thêm/bỏ thành viên', () => {
    const users = [user('cu', 'bm', [{ roleKey: ROLE.HEAD, unitId: 'ban_dt' }]), user('moi', 'bm'), user('tv', 'bm'), user('bo', 'bm', [{ roleKey: ROLE.MEMBER, unitId: 'ban_dt' }])];
    const ch = unitAccessChanges(users, 'ban_dt', 'moi', ['tv']);
    const by = Object.fromEntries(ch.map((c) => [c.uid, c.assignments]));
    expect(by.cu).toEqual([]);
    expect(by.moi).toEqual([{ roleKey: ROLE.HEAD, unitId: 'ban_dt' }]);
    expect(by.tv).toEqual([{ roleKey: ROLE.MEMBER, unitId: 'ban_dt' }]);
    expect(by.bo).toEqual([]);
  });
  it('không đổi gì khi đã đúng', () => {
    const users = [user('h', 'bm', [{ roleKey: ROLE.HEAD, unitId: 'ban_dt' }]), user('t', 'bm', [{ roleKey: ROLE.MEMBER, unitId: 'ban_dt' }])];
    expect(unitAccessChanges(users, 'ban_dt', 'h', ['t'])).toEqual([]);
  });
});

describe('khác', () => {
  it('membersOf và grantsOf', () => {
    const users = [user('a', 'ban_dt'), user('b', 'bm', [{ roleKey: ROLE.GRANT_APPROVE, unitId: 'khoa' }]), user('c', 'bm')];
    expect(membersOf(users, 'ban_dt').map((u) => u.uid)).toEqual(['a']);
    expect(grantsOf(users)).toEqual([{ uid: 'b', roleKey: ROLE.GRANT_APPROVE, unitId: 'khoa' }]);
  });
  it('makeRoster tính sẵn scopes', () => {
    const r = makeRoster({ email: ' X@Y.vn ', name: 'X', unitId: 'ban_dt', roleKey: ROLE.HEAD }, MODEL_ROLES, units, 'admin', '2026-01-01T00:00:00.000Z');
    expect(r.email).toBe('x@y.vn');
    expect(r.scopes['task.approve']).toEqual(['ban_dt']);
    expect(r.uid).toBeNull();
  });
});
