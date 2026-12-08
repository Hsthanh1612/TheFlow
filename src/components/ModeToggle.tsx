import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { useAuth } from '../state/auth';
import { setMode, useMode } from '../state/theme';
import { saveMode } from '../services/firebase/featuresRepo';

const isDark = (m: string) => m === 'dark' || (m === 'auto' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);

/** Nút gạt sáng/tối nhỏ gọn trên thanh trên. */
export function ModeToggle() {
  const mode = useMode();
  const { profile } = useAuth();
  const dark = isDark(mode);
  const btn = useRef<HTMLButtonElement>(null);
  const live = useRef({ dark, uid: profile?.uid });
  live.current = { dark, uid: profile?.uid };
  const want = useRef<boolean | null>(null); // chế độ người dùng muốn (null = đang yên)
  const busy = useRef(false);

  // Không bao giờ ngắt hiệu ứng đang chạy (Chromium có thể sập): bấm giữa chừng chỉ ghi nhớ ý muốn, chạy tiếp khi hiệu ứng xong.
  function drain() {
    const el = btn.current;
    if (busy.current || !el) return;
    const wantDark = want.current;
    if (wantDark === null || wantDark === live.current.dark) {
      want.current = null;
      return;
    }
    const next = wantDark ? 'dark' : 'light';
    if (live.current.uid) void saveMode(live.current.uid, next).catch(() => undefined);
    const apply = () => flushSync(() => setMode(next));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition !== 'function' || reduce) { apply(); want.current = null; return; }
    // Giao diện mới loang ra thành vòng tròn từ đúng chỗ bấm cho tới khi phủ kín màn hình.
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    busy.current = true;
    root.classList.add('vt-mode');
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, { duration: 780, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => undefined);
    vt.finished.finally(() => {
      busy.current = false;
      root.classList.remove('vt-mode');
      drain();
    });
  }

  function flip() {
    want.current = !(want.current ?? live.current.dark);
    drain();
  }

  // Trong lúc đang chuyển, trình duyệt chỉ vẽ ảnh chụp nên cú bấm trúng thẻ <html> chứ không tới nút: tự nhận ra bấm vào vùng nút.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = btn.current;
      if (!el || e.target !== document.documentElement) return;
      const r = el.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) flip();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  });

  return (
    <button ref={btn} type="button" className={`modetog${dark ? ' dark' : ''}`} data-guide="theme" role="switch" aria-checked={dark} aria-label="Chế độ tối" title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'} onClick={flip}>
      <svg className="mt-sun" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      <svg className="mt-moon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      <span className="mt-knob" />
    </button>
  );
}
