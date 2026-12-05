import { collection, deleteDoc, doc, onSnapshot, writeBatch } from 'firebase/firestore';
import { getServices } from './init';
import { nowIso } from './ids';
import { classify, type AppError } from '../errors';
import { makeRoster, normEmail, type RosterEntry } from '../../domain/org';
import { computeScopes } from '../../domain/permissions';
import type { Assignment, OrgUnit, Role, UserProfile } from '../../domain/types';

export interface RosterDoc extends RosterEntry { id: string }

export function subscribeRoster(onChange: (r: RosterDoc[]) => void, onErr: (e: AppError) => void): () => void {
  return onSnapshot(collection(getServices().db, 'roster'), (s) => onChange(s.docs.map((d) => ({ id: d.id, ...(d.data() as RosterEntry) }))), (e) => onErr(classify(e)));
}

export interface RosterInput { email: string; name: string; unitId: string | null; roleKey: string }

/** Thêm/cập nhật nhiều nhân sự: ghi roster; nếu người đó đã có tài khoản thì cập nhật luôn vai trò của họ. */
export async function saveRoster(inputs: RosterInput[], users: UserProfile[], roles: Role[], units: OrgUnit[], by: string): Promise<number> {
  const { db } = getServices();
  try {
    for (let i = 0; i < inputs.length; i += 200) {
      const b = writeBatch(db);
      for (const x of inputs.slice(i, i + 200)) {
        const existing = users.find((u) => normEmail(u.email) === normEmail(x.email));
        const entry = makeRoster({ ...x, uid: null }, roles, units, by, nowIso());
        b.set(doc(db, 'roster', entry.email), entry);
        if (existing && !existing.assignments.some((a) => a.unitId === x.unitId && a.roleKey === x.roleKey) && x.unitId && x.roleKey) {
          const asg: Assignment[] = [...existing.assignments, { roleKey: x.roleKey, unitId: x.unitId }];
          b.update(doc(db, 'users', existing.uid), { active: true, unitId: existing.unitId ?? x.unitId, assignments: asg, scopes: computeScopes(asg, roles, units) });
        }
      }
      await b.commit();
    }
    return inputs.length;
  } catch (e) {
    throw classify(e);
  }
}

export async function removeRoster(email: string): Promise<void> {
  try { await deleteDoc(doc(getServices().db, 'roster', normEmail(email))); } catch (e) { throw classify(e); }
}

/** Cập nhật vai trò cho nhiều người một lượt (thiết lập Ban, ủy quyền). */
export async function applyAssignments(changes: { uid: string; assignments: Assignment[] }[], roles: Role[], units: OrgUnit[]): Promise<void> {
  const { db } = getServices();
  try {
    for (let i = 0; i < changes.length; i += 400) {
      const b = writeBatch(db);
      for (const c of changes.slice(i, i + 400)) b.update(doc(db, 'users', c.uid), { assignments: c.assignments, scopes: computeScopes(c.assignments, roles, units) });
      await b.commit();
    }
  } catch (e) {
    throw classify(e);
  }
}
