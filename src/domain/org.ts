import { computeScopes } from './permissions';
import type { Assignment, OrgUnit, Role, Scopes, UserProfile } from './types';

/** Khoá vai trò của mô hình 4 vai trò + 2 quyền ủy quyền. Giữ khoá cũ để không phải chuyển dữ liệu. */
export const ROLE = {
  DEAN: 'truong_khoa',
  HEAD: 'truong_bo_mon',
  MEMBER: 'giang_vien',
  CLERK: 'giao_vu',
  GRANT_ASSIGN: 'uq_giao_viec',
  GRANT_APPROVE: 'uq_duyet',
} as const;

export const GRANT_ROLES: string[] = [ROLE.GRANT_ASSIGN, ROLE.GRANT_APPROVE];

/** Định nghĩa chuẩn của các vai trò theo mô hình mới (dùng cho cấu hình mặc định và nút nâng cấp). */
export const MODEL_ROLES: Role[] = [
  { key: ROLE.DEAN, name: 'Chủ nhiệm khoa', permissions: ['task.view_all', 'task.assign', 'task.bulk_assign', 'task.approve', 'task.reassign', 'task.extend', 'manage.view', 'report.export', 'config.edit', 'user.manage'], archived: false },
  { key: ROLE.HEAD, name: 'Trưởng đơn vị (bộ môn/ban)', permissions: ['task.view_all', 'task.assign', 'task.bulk_assign', 'task.approve', 'task.reassign', 'task.extend', 'manage.view', 'report.export'], archived: false },
  { key: ROLE.MEMBER, name: 'Thành viên', permissions: [], archived: false },
  { key: ROLE.CLERK, name: 'Thư ký / Giáo vụ', permissions: ['task.view_all', 'manage.view', 'report.export'], archived: false },
  { key: ROLE.GRANT_ASSIGN, name: 'Được giao quyền giao việc', permissions: ['task.view_all', 'task.assign', 'task.bulk_assign', 'manage.view'], archived: false },
  { key: ROLE.GRANT_APPROVE, name: 'Được giao quyền duyệt', permissions: ['task.view_all', 'task.approve', 'task.extend', 'manage.view'], archived: false },
];

const sameRole = (a: Role, b: Role) => a.name === b.name && !a.archived && [...a.permissions].sort().join() === [...b.permissions].sort().join();

/** Các vai trò cần ghi để cấu hình hiện tại khớp mô hình mới (rỗng = đã khớp). */
export function rolesUpgrade(current: Role[]): Role[] {
  return MODEL_ROLES.filter((m) => {
    const c = current.find((r) => r.key === m.key);
    return !c || !sameRole(c, m);
  });
}

export const normEmail = (s: string): string => s.trim().toLowerCase();
const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
export const isEmail = (s: string): boolean => EMAIL_RE.test(s.trim());

export interface RosterLine { email: string; name: string }

/** Đọc danh sách dán từ Excel: mỗi dòng "email, Họ tên" (phân cách bằng dấu phẩy, chấm phẩy hoặc Tab). */
export function parseRosterLines(text: string): { rows: RosterLine[]; errors: string[] } {
  const rows: RosterLine[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((line, i) => {
    const raw = line.trim();
    if (!raw) return;
    const [a = '', ...rest] = raw.split(/[\t,;]/).map((x) => x.trim());
    let email = a;
    let name = rest.join(' ').trim();
    if (!isEmail(email) && isEmail(rest[rest.length - 1] ?? '')) { email = rest[rest.length - 1]!; name = [a, ...rest.slice(0, -1)].join(' ').trim(); }
    if (!isEmail(email)) { errors.push(`Dòng ${i + 1}: thiếu email hợp lệ.`); return; }
    const e = normEmail(email);
    if (seen.has(e)) { errors.push(`Dòng ${i + 1}: email ${e} bị lặp.`); return; }
    seen.add(e);
    rows.push({ email: e, name: (name || e.split('@')[0]!).slice(0, 100) });
  });
  return { rows, errors };
}

export const hasAssignment = (u: { assignments: Assignment[] }, roleKey: string, unitId: string) => u.assignments.some((a) => a.roleKey === roleKey && a.unitId === unitId);
export const addAssignment = (list: Assignment[], roleKey: string, unitId: string): Assignment[] => (list.some((a) => a.roleKey === roleKey && a.unitId === unitId) ? list : [...list, { roleKey, unitId }]);
export const removeAssignment = (list: Assignment[], roleKey: string, unitId: string): Assignment[] => list.filter((a) => !(a.roleKey === roleKey && a.unitId === unitId));

/** Thành viên của một đơn vị: đơn vị chính là unitId, hoặc có vai trò gán tại đơn vị đó. */
export function membersOf(users: UserProfile[], unitId: string): UserProfile[] {
  return users.filter((u) => u.unitId === unitId || u.assignments.some((a) => a.unitId === unitId));
}

export interface AccessChange { uid: string; assignments: Assignment[] }

/**
 * Thay đổi vai trò khi thiết lập một đơn vị: đặt trưởng đơn vị (bỏ vai trò trưởng của người cũ) và danh sách thành viên
 * (thêm/bỏ vai trò Thành viên tại đơn vị). Người có đơn vị chính là đơn vị này không bị gỡ.
 */
export function unitAccessChanges(users: UserProfile[], unitId: string, headUid: string | null, memberUids: string[]): AccessChange[] {
  const want = new Set(memberUids);
  if (headUid) want.add(headUid);
  const out: AccessChange[] = [];
  for (const u of users) {
    let a = u.assignments;
    if (u.uid === headUid) a = addAssignment(a, ROLE.HEAD, unitId);
    else a = removeAssignment(a, ROLE.HEAD, unitId);
    if (want.has(u.uid) && u.uid !== headUid && u.unitId !== unitId) a = addAssignment(a, ROLE.MEMBER, unitId);
    if (!want.has(u.uid) || u.uid === headUid) a = removeAssignment(a, ROLE.MEMBER, unitId);
    if (JSON.stringify(a) !== JSON.stringify(u.assignments)) out.push({ uid: u.uid, assignments: a });
  }
  return out;
}

export interface Grant { uid: string; roleKey: string; unitId: string }
export function grantsOf(users: UserProfile[]): Grant[] {
  return users.flatMap((u) => u.assignments.filter((a) => GRANT_ROLES.includes(a.roleKey)).map((a) => ({ uid: u.uid, roleKey: a.roleKey, unitId: a.unitId })));
}

/** Bản ghi nhân sự: vai trò soạn sẵn theo email, tài khoản nhận khi đăng nhập lần đầu. */
export interface RosterEntry {
  email: string;
  name: string;
  unitId: string | null;
  assignments: Assignment[];
  scopes: Scopes;
  /** Tài khoản tên đăng nhập do quản trị tạo: gắn uid để không cần email đã xác minh. */
  uid: string | null;
  createdAt: string;
  createdBy: string;
}

export function makeRoster(input: { email: string; name: string; unitId: string | null; roleKey: string; uid?: string | null }, roles: Role[], units: OrgUnit[], by: string, at: string): RosterEntry {
  const assignments = input.unitId && input.roleKey ? [{ roleKey: input.roleKey, unitId: input.unitId }] : [];
  return { email: normEmail(input.email), name: input.name.trim().slice(0, 100) || normEmail(input.email).split('@')[0]!, unitId: input.unitId, assignments, scopes: computeScopes(assignments, roles, units), uid: input.uid ?? null, createdAt: at, createdBy: by };
}
