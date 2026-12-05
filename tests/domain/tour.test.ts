import { describe, expect, it } from 'vitest';
import { TOUR, buildTour } from '../../src/domain/tour';

describe('buildTour', () => {
  it('chỉ giữ mục có lời giải thích, bỏ trùng, giữ thứ tự', () => {
    const s = buildTour(['/', 'khong-co', '/', '/tasks/kanban'], 'member');
    expect(s.map((x) => x.key)).toEqual(['/', '/tasks/kanban']);
  });
  it('lời giải thích đổi theo vai trò, có mặc định', () => {
    expect(buildTour(['/'], 'member')[0]!.text).not.toBe(buildTour(['/'], 'head')[0]!.text);
    expect(buildTour(['/docs'], 'dean')[0]!.text).toBe(TOUR['/docs']!.text);
  });
  it('ngắn gọn: mỗi lời dưới 190 ký tự', () => {
    for (const t of Object.values(TOUR)) {
      expect(t.text.length).toBeLessThan(190);
      for (const v of Object.values(t.byRole ?? {})) expect(v!.length).toBeLessThan(190);
    }
  });
});
