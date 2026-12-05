import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { makeEnv, NOW, seed } from './helpers';

let env: RulesTestEnvironment;
beforeAll(async () => { env = await makeEnv(); });
afterAll(async () => { await env.cleanup(); });
beforeEach(async () => { await seed(env); });

const ctx = (uid: string, email: string, verified: boolean) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
const admin = () => env.authenticatedContext('admin', { email: 'admin@x.vn' }).firestore();
const assignments = [{ roleKey: 'truong_bo_mon', unitId: 'bm1' }];
const scopes = { 'task.approve': ['bm1'] };
const roster = (over: object = {}) => ({ email: 'moi@truong.vn', name: 'Người Mới', unitId: 'bm1', assignments, scopes, uid: null, createdAt: NOW, createdBy: 'admin', ...over });
const profile = (over: object = {}) => ({ name: 'Người Mới', email: 'moi@truong.vn', active: true, unitId: 'bm1', assignments, scopes, createdAt: NOW, ...over });
const putRoster = (data: object, id = 'moi@truong.vn') => env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), `roster/${id}`), data); });

describe('danh sách nhân sự (roster)', () => {
  it('chỉ người quản lý người dùng mới tạo/xem/xoá', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'roster/moi@truong.vn'), roster()));
    await assertSucceeds(getDocs(collection(admin(), 'roster')));
    await assertFails(setDoc(doc(ctx('head1', 'head1@x.vn', true), 'roster/x@truong.vn'), roster({ email: 'x@truong.vn', createdBy: 'head1' })));
    await assertFails(getDocs(collection(ctx('head1', 'head1@x.vn', true), 'roster')));
    await assertSucceeds(deleteDoc(doc(admin(), 'roster/moi@truong.vn')));
  });
  it('khoá tài liệu phải đúng email, không giả người tạo', async () => {
    await assertFails(setDoc(doc(admin(), 'roster/khac@truong.vn'), roster()));
    await assertFails(setDoc(doc(admin(), 'roster/moi@truong.vn'), roster({ createdBy: 'head1' })));
    await assertFails(setDoc(doc(admin(), 'roster/moi@truong.vn'), roster({ la: 1 })));
  });
  it('người có email trùng đọc được bản ghi của mình, người khác thì không', async () => {
    await putRoster(roster());
    await assertSucceeds(getDoc(doc(ctx('u1', 'moi@truong.vn', true), 'roster/moi@truong.vn')));
    await assertFails(getDoc(doc(ctx('u2', 'khac@truong.vn', true), 'roster/moi@truong.vn')));
  });
});

describe('nhận vai trò từ danh sách khi đăng nhập lần đầu', () => {
  it('Google (email đã xác minh) nhận đúng vai trò, đã kích hoạt', async () => {
    await putRoster(roster());
    await assertSucceeds(setDoc(doc(ctx('u1', 'moi@truong.vn', true), 'users/u1'), profile()));
  });
  it('email chưa xác minh thì không nhận được (chặn đăng ký giả email)', async () => {
    await putRoster(roster());
    await assertFails(setDoc(doc(ctx('u1', 'moi@truong.vn', false), 'users/u1'), profile()));
  });
  it('tài khoản tên đăng nhập: chỉ đúng uid đã gắn mới nhận được', async () => {
    await putRoster(roster({ email: 'cnk@khoa.test', uid: 'u9' }), 'cnk@khoa.test');
    await assertSucceeds(setDoc(doc(ctx('u9', 'cnk@khoa.test', false), 'users/u9'), profile({ email: 'cnk@khoa.test' })));
    await assertFails(setDoc(doc(ctx('u8', 'cnk@khoa.test', false), 'users/u8'), profile({ email: 'cnk@khoa.test' })));
  });
  it('không tự nâng quyền khác danh sách', async () => {
    await putRoster(roster());
    const db = ctx('u1', 'moi@truong.vn', true);
    await assertFails(setDoc(doc(db, 'users/u1'), profile({ scopes: { 'user.manage': ['*'] } })));
    await assertFails(setDoc(doc(db, 'users/u1'), profile({ assignments: [{ roleKey: 'quan_tri', unitId: 'khoa' }] })));
    await assertFails(setDoc(doc(db, 'users/u1'), profile({ unitId: 'bm2' })));
    await assertFails(setDoc(doc(db, 'users/u2'), profile()));
  });
  it('không có trong danh sách thì chỉ tạo được hồ sơ chờ kích hoạt', async () => {
    const db = ctx('u3', 'la@truong.vn', true);
    await assertFails(setDoc(doc(db, 'users/u3'), profile({ email: 'la@truong.vn' })));
    await assertSucceeds(setDoc(doc(db, 'users/u3'), { name: 'Lạ', email: 'la@truong.vn', active: false, unitId: null, assignments: [], scopes: {}, createdAt: NOW }));
  });
});
