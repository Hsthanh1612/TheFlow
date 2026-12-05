import { Icon } from './ui';
import { startTour } from '../state/tour';

/** Nút “?” cạnh nút sáng/tối: bấm để được hướng dẫn từng mục trên giao diện. */
export function GuideButton() {
  return (
    <button type="button" className="ib guidebtn" data-guide="guide" aria-label="Hướng dẫn sử dụng" title="Hướng dẫn sử dụng" onClick={startTour}>
      <Icon name="help" size={18} />
    </button>
  );
}
