import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useAuth } from '../state/auth';
import { stopTour, useTourOpen } from '../state/tour';
import { guideRoleOf } from '../domain/guide';
import { buildTour } from '../domain/tour';

interface Box { top: number; left: number; width: number; height: number }

const target = (key: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-guide="${CSS.escape(key)}"]`);

/** Chuyến hướng dẫn: làm nổi từng mục đang hiện trên giao diện và giải thích ngắn theo vai trò của người dùng. */
export function Tour() {
  const open = useTourOpen();
  const { profile, isAdmin } = useAuth();
  if (!open || !profile) return null;
  return <TourRun role={guideRoleOf(profile.assignments, isAdmin)} />;
}

function TourRun({ role }: { role: ReturnType<typeof guideRoleOf> }) {
  const steps = useMemo(() => buildTour([...document.querySelectorAll<HTMLElement>('[data-guide]')].map((e) => e.dataset.guide!), role), [role]);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const step = steps[i];

  useLayoutEffect(() => {
    if (!step) return;
    const el = target(step.key);
    if (!el) return;
    const det = el.closest('details');
    if (det && !det.open) det.open = true;
    el.scrollIntoView({ block: 'nearest' });
    const measure = () => { const r = el.getBoundingClientRect(); setBox({ top: r.top, left: r.left, width: r.width, height: r.height }); };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, [step]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stopTour();
      else if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, steps.length - 1));
      else if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, [steps.length]);

  if (!step) return null;
  const W = 300;
  const vw = window.innerWidth, vh = window.innerHeight;
  const pop = box ? {
    left: Math.max(12, Math.min(vw - W - 12, box.left + box.width + 16 < vw - W ? box.left + box.width + 16 : box.left)),
    top: Math.max(12, Math.min(vh - 190, box.left + box.width + 16 < vw - W ? box.top - 8 : box.top + box.height + 12)),
  } : { left: 12, top: 12 };
  const last = i === steps.length - 1;
  return (
    <div className="tour" role="dialog" aria-label="Hướng dẫn giao diện">
      {box && <div className="tour-hl" style={{ top: box.top - 4, left: box.left - 4, width: box.width + 8, height: box.height + 8 }} />}
      <div className="tour-pop" style={{ left: pop.left, top: pop.top, width: W }}>
        <small>{i + 1} / {steps.length}</small>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button className="linkbtn" onClick={stopTour}>Bỏ qua</button>
          <span className="row">
            {i > 0 && <button className="btn sm" onClick={() => setI(i - 1)}>Trước</button>}
            <button className="btn pri sm" onClick={() => (last ? stopTour() : setI(i + 1))}>{last ? 'Xong' : 'Tiếp'}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
