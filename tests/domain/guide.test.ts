import { describe, expect, it } from 'vitest';
import { GUIDES, guideRoleOf } from '../../src/domain/guide';

describe('guideRoleOf', () => {
  it('chọn vai trò cao nhất; mặc định là thành viên', () => {
    expect(guideRoleOf([], false)).toBe('member');
    expect(guideRoleOf([{ roleKey: 'giang_vien', unitId: 'a' }, { roleKey: 'truong_bo_mon', unitId: 'a' }], false)).toBe('head');
    expect(guideRoleOf([{ roleKey: 'truong_khoa', unitId: 'khoa' }], false)).toBe('dean');
    expect(guideRoleOf([{ roleKey: 'giao_vu', unitId: 'khoa' }], false)).toBe('clerk');
    expect(guideRoleOf([{ roleKey: 'uq_duyet', unitId: 'khoa' }], false)).toBe('member');
    expect(guideRoleOf([], true)).toBe('dean');
  });
  it('mỗi hướng dẫn ngắn: 3–4 bước, mỗi bước một câu', () => {
    for (const g of GUIDES) {
      expect(g.steps.length).toBeGreaterThanOrEqual(3);
      expect(g.steps.length).toBeLessThanOrEqual(4);
      for (const s of g.steps) expect(s.d.length).toBeLessThan(140);
    }
  });
});
