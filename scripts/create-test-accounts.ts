// Tạo 4 tài khoản thử TRÊN DATABASE THẬT: Chủ nhiệm khoa, Trưởng Ban Đào tạo, hai Thành viên (không quyền quản lý việc).
// Chạy một lần, bằng tài khoản quản trị của bạn (mật khẩu chỉ nằm trong biến môi trường của lệnh, không lưu ở đâu):
//   ADMIN_EMAIL=... ADMIN_PASSWORD=... VITE_FIREBASE_API_KEY=... VITE_FIREBASE_AUTH_DOMAIN=... VITE_FIREBASE_PROJECT_ID=... VITE_FIREBASE_APP_ID=... \
//   npx tsx scripts/create-test-accounts.ts
// Chạy lại nhiều lần được (đã có thì bỏ qua). Mật khẩu 3 tài khoản thử: TEST_PASSWORD (mặc định 123123).
import { initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc, writeBatch } from 'firebase/firestore';
import { MODEL_ROLES, makeRoster, rolesUpgrade, ROLE } from '../src/domain/org';
import { computeScopes } from '../src/domain/permissions';
import type { OrgUnit, Role } from '../src/domain/types';

const need = (k: string): string => { const v = process.env[k]; if (!v) throw new Error(`Thiếu biến môi trường ${k}`); return v; };
const config = { apiKey: need('VITE_FIREBASE_API_KEY'), authDomain: need('VITE_FIREBASE_AUTH_DOMAIN'), projectId: need('VITE_FIREBASE_PROJECT_ID'), appId: need('VITE_FIREBASE_APP_ID') };
if (config.projectId.startsWith('demo-')) throw new Error('Đây là project demo; script này dành cho database thật.');
const TEST_PASSWORD = process.env.TEST_PASSWORD ?? '123123';
const DOMAIN = process.env.VITE_USERNAME_DOMAIN ?? 'khoa.test';
const at = () => new Date().toISOString();

const ACCOUNTS = [
  { login: 'chu_nhiem', name: 'Chủ nhiệm Khoa (test)', unit: 'khoa', role: ROLE.DEAN },
  { login: 'truong_ban', name: 'Trưởng Ban Đào tạo (test)', unit: 'ban_dt', role: ROLE.HEAD },
  { login: 'thanh_vien_1', name: 'Thành viên 1 (test)', unit: 'ban_dt', role: ROLE.MEMBER },
  { login: 'thanh_vien_2', name: 'Thành viên 2 (test)', unit: 'ban_dt', role: ROLE.MEMBER },
];

async function main() {
  const admin = initializeApp(config, 'admin');
  const aAuth = getAuth(admin); const aDb = getFirestore(admin);
  const cred = await signInWithEmailAndPassword(aAuth, need('ADMIN_EMAIL'), need('ADMIN_PASSWORD'));
  console.log('Đã đăng nhập quản trị:', cred.user.email);

  // 1) Cấu hình: vai trò theo mô hình mới + đơn vị Ban Đào tạo (chỉ thêm/ghi đè đúng các mục này)
  const up = rolesUpgrade([]); // luôn ghi đủ để khớp mô hình
  const b = writeBatch(aDb);
  for (const r of up) b.set(doc(aDb, 'roles', r.key), r);
  const ban: OrgUnit = { id: 'ban_dt', parentId: 'khoa', name: 'Ban Đào tạo', kind: 'ban', color: '#2FA66A', headId: null, archived: false };
  if (!(await getDoc(doc(aDb, 'units', 'ban_dt'))).exists()) b.set(doc(aDb, 'units', 'ban_dt'), ban);
  await b.commit();
  const roles: Role[] = MODEL_ROLES;
  const units: OrgUnit[] = [{ id: 'khoa', parentId: null, name: 'Khoa', kind: 'khoa', color: '#2F6BE0', headId: null, archived: false }, ban];

  // 2) Từng tài khoản: tạo đăng nhập, soạn roster gắn đúng uid, rồi chính tài khoản nhận hồ sơ qua Rules
  for (const a of ACCOUNTS) {
    const email = `${a.login}@${DOMAIN}`;
    const app = initializeApp(config, a.login);
    const auth = getAuth(app); const db = getFirestore(app);
    let uid: string;
    try { uid = (await createUserWithEmailAndPassword(auth, email, TEST_PASSWORD)).user.uid; }
    catch { uid = (await signInWithEmailAndPassword(auth, email, TEST_PASSWORD)).user.uid; }
    const entry = makeRoster({ email, name: a.name, unitId: a.unit, roleKey: a.role, uid }, roles, units, cred.user.uid, at());
    await setDoc(doc(aDb, 'roster', entry.email), entry);
    if ((await getDoc(doc(db, 'users', uid))).exists()) { console.log('Đã có:', email); continue; }
    await setDoc(doc(db, 'users', uid), { name: entry.name, email, active: true, unitId: entry.unitId, assignments: entry.assignments, scopes: computeScopes(entry.assignments, roles, units), createdAt: at() });
    console.log('Đã tạo:', email, '·', a.role, '@', a.unit);
  }
  console.log(`Xong. Đăng nhập bằng tên tài khoản (chu_nhiem / truong_ban / thanh_vien_1 / thanh_vien_2) + mật khẩu ${TEST_PASSWORD}.`);
  process.exit(0);
}
main().catch((e) => { console.error('Lỗi:', e instanceof Error ? e.message : e); process.exit(1); });
