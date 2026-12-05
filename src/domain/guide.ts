import { ROLE } from './org';
import type { Assignment } from './types';

export type GuideRole = 'member' | 'head' | 'dean' | 'clerk';

export interface Guide {
  role: GuideRole;
  title: string;
  who: string;
  steps: { t: string; d: string }[];
  tip?: string;
}

/** Hướng dẫn ngắn theo vai trò: mỗi vai trò vài bước, mỗi bước một câu. */
export const GUIDES: Guide[] = [
  {
    role: 'member', title: 'Thành viên', who: 'Nhận việc, làm và nộp.',
    steps: [
      { t: 'Xem việc của bạn', d: 'Mở “Việc của tôi”. Việc sắp đến hạn hoặc quá hạn nằm ở trên cùng.' },
      { t: 'Bắt đầu làm', d: 'Bấm vào việc, chuyển sang “Đang làm”. Tick từng mục trong danh sách việc cần làm.' },
      { t: 'Nộp kết quả', d: 'Bấm “Nộp để duyệt” khi xong. Người duyệt sẽ nhận được thông báo.' },
      { t: 'Cần thêm thời gian?', d: 'Viết bình luận trong việc, nhờ người giao việc hoặc Trưởng đơn vị bấm “Gia hạn”.' },
    ],
    tip: 'Muốn tìm nhanh một việc hay một trang: bấm Ctrl + K (máy Mac: ⌘ + K).',
  },
  {
    role: 'head', title: 'Trưởng đơn vị (bộ môn, ban)', who: 'Giao việc, duyệt và chốt cuối trong đơn vị của bạn.',
    steps: [
      { t: 'Giao việc', d: 'Bấm “Tạo việc”, chọn người phụ trách và hạn. Giao nhiều người một lúc ở “Giao công việc”.' },
      { t: 'Duyệt việc', d: 'Mở “Chờ duyệt”. Bấm “Duyệt / Hoàn thành” nếu đạt, hoặc trả lại kèm lý do.' },
      { t: 'Việc lớn hơn thẩm quyền', d: 'Bấm “Chủ nhiệm khoa duyệt” để chuyển lên. Việc bình thường bạn tự chốt.' },
      { t: 'Theo dõi', d: '“Cảnh báo quá hạn” cho biết việc nào chậm. Bấm “Tạo lời nhắc” để nhắc người phụ trách.' },
    ],
    tip: 'Bạn chỉ thấy và quyết định việc trong đơn vị của mình.',
  },
  {
    role: 'dean', title: 'Chủ nhiệm khoa', who: 'Nhìn toàn Khoa, duyệt việc được chuyển lên và ủy quyền.',
    steps: [
      { t: 'Nắm tình hình', d: 'Mở “Tổng quan” để xem việc đang chạy, quá hạn và tiến độ từng đơn vị.' },
      { t: 'Duyệt việc chuyển lên', d: 'Vào “Chờ duyệt”. Chỉ những việc Trưởng đơn vị chuyển lên mới cần bạn.' },
      { t: 'Ủy quyền', d: 'Cấu hình, tab “Ủy quyền”: chọn người, chọn “Giao việc” hoặc “Duyệt việc”, chọn phạm vi. Thu hồi bất cứ lúc nào.' },
      { t: 'Thêm người, lập Ban', d: 'Cấu hình, “Nhân sự”: dán danh sách email. “Đơn vị & Ban”: lập Ban mới trong 3 bước.' },
    ],
    tip: 'Người trong danh sách nhân sự chỉ cần bấm “Đăng nhập bằng Google” bằng email trường là có đúng vai trò.',
  },
  {
    role: 'clerk', title: 'Thư ký / Giáo vụ', who: 'Theo dõi toàn Khoa và làm báo cáo, không duyệt việc.',
    steps: [
      { t: 'Xem toàn Khoa', d: 'Dùng “Lịch Khoa”, “Timeline” và “Bảng Kanban” để xem việc của mọi đơn vị.' },
      { t: 'Theo dõi tiến độ', d: '“Tổng quan” và “Cảnh báo quá hạn” cho biết việc nào cần nhắc.' },
      { t: 'Làm báo cáo', d: '“Báo cáo & xuất file”: chọn khoảng thời gian rồi xuất ra Excel.' },
    ],
  },
];

/** Vai trò hiển thị mặc định của một người: quyền cao nhất trong các vai trò được gán. */
export function guideRoleOf(assignments: Assignment[], isAdmin: boolean): GuideRole {
  if (isAdmin) return 'dean';
  const has = (k: string) => assignments.some((a) => a.roleKey === k);
  if (has(ROLE.DEAN) || has('quan_tri')) return 'dean';
  if (has(ROLE.HEAD)) return 'head';
  if (has(ROLE.CLERK)) return 'clerk';
  return 'member';
}
