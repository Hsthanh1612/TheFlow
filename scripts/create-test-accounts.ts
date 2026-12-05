// Tạo 4 tài khoản thử TRÊN DATABASE THẬT: Chủ nhiệm khoa, Trưởng Ban Đào tạo, hai Thành viên (không quyền quản lý việc).
// Chạy một lần trong thư mục dự án:  npm run seed:accounts
// Script hỏi tài khoản và mật khẩu quản trị của bạn (không lưu ở đâu), tự lấy cấu hình Firebase từ Firebase CLI đã đăng nhập.
// Chạy lại nhiều lần được (đã có thì bỏ qua). Mật khẩu 4 tài khoản thử: TEST_PASSWORD (mặc định 123123).
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline';
import { initializeApp } from 'firebase/app';
import { createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc, writeBatch } from 'firebase/firestore';
import { MODEL_ROLES, makeRoster, rolesUpgrade, ROLE } from '../src/domain/org';
import { computeScopes } from '../src/domain/permissions';
import type { OrgUnit, Role } from '../src/domain/types';

const PROJECT = process.env.FIREBASE_PROJECT ?? 'khoa-viec-261117-5550';

/** Hỏi một dòng; `hidden` = không hiện ký tự khi gõ (mật khẩu). */
function ask(q: string, hidden = false): Promise<string> {
  return new Promise((res) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) { (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); }; }
    rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write('\n'); res(a.trim()); });
  });
}

/** Cấu hình web của app (công khai, không phải bí mật): lấy từ biến môi trường, nếu thiếu thì hỏi Firebase CLI đã đăng nhập. */
function webConfig() {
  const e = process.env;
  if (e.VITE_FIREBASE_API_KEY && e.VITE_FIREBASE_AUTH_DOMAIN && e.VITE_FIREBASE_PROJECT_ID && e.VITE_FIREBASE_APP_ID) {
    return { apiKey: e.VITE_FIREBASE_API_KEY, authDomain: e.VITE_FIREBASE_AUTH_DOMAIN, projectId: e.VITE_FIREBASE_PROJECT_ID, appId: e.VITE_FIREBASE_APP_ID };
  }
  const out = execFileSync('npx', ['firebase', 'apps:sdkconfig', 'WEB', '--project', PROJECT], { encoding: 'utf8' });
  const get = (k: string) => new RegExp(`"?${k}"?\\s*:\\s*"([^"]+)"`).exec(out)?.[1] ?? '';
  const c = { apiKey: get('apiKey'), authDomain: get('authDomain'), projectId: get('projectId'), appId: get('appId') };
  if (!c.apiKey || !c.appId) throw new Error('Không lấy được cấu hình Firebase. Hãy chạy "npx firebase login" rồi thử lại.');
  return c;
}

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
  const config = webConfig();
  if (config.projectId.startsWith('demo-')) throw new Error('Đây là project demo; script này dành cho database thật.');
  const adminEmail = process.env.ADMIN_EMAIL ?? (await ask('Tài khoản quản trị (email hoặc tên đăng nhập): '));
  const adminPassword = process.env.ADMIN_PASSWORD ?? (await ask('Mật khẩu: ', true));
  const admin = initializeApp(config, 'admin');
  const aAuth = getAuth(admin); const aDb = getFirestore(admin);
  const cred = await signInWithEmailAndPassword(aAuth, adminEmail.includes('@') ? adminEmail : `${adminEmail}@${DOMAIN}`, adminPassword);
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
