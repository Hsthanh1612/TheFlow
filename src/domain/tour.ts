import type { GuideRole } from './guide';

export interface TourText { title: string; text: string; byRole?: Partial<Record<GuideRole, string>> }

/** Giải thích từng mục của giao diện, khoá = giá trị data-guide. Mỗi mục: tiêu đề + 1–2 câu; có thể có lời riêng theo vai trò. */
export const TOUR: Record<string, TourText> = {
  search: { title: 'Tìm kiếm', text: 'Gõ tên việc rồi Enter để tìm. Bấm ⌘K (hoặc Ctrl+K) để nhảy nhanh tới bất kỳ trang hay việc nào.' },
  '/': { title: 'Việc của tôi', text: 'Mọi việc đang giao cho bạn. Việc sắp đến hạn hoặc quá hạn ở trên cùng.', byRole: {
    head: 'Việc của bạn và những việc đang chờ bạn xử lý. Việc sắp đến hạn hoặc quá hạn ở trên cùng.',
    dean: 'Việc của riêng bạn và những việc chờ bạn duyệt. Muốn nhìn cả Khoa, vào “Tổng quan”.',
    clerk: 'Việc được giao cho bạn. Muốn xem việc của cả Khoa, dùng Lịch, Timeline hoặc Kanban.',
  } },
  '/tasks/kanban': { title: 'Bảng Kanban', text: 'Việc xếp thành cột theo trạng thái: Chờ làm, Đang làm, Chờ duyệt, Hoàn thành. Kéo thẻ để đổi trạng thái.', byRole: {
    member: 'Việc của bạn xếp theo trạng thái. Kéo thẻ sang cột mới khi bạn làm tiếp hoặc nộp.',
    head: 'Việc của đơn vị bạn xếp theo trạng thái. Kéo thẻ để chuyển bước, hoặc duyệt ngay ở cột “Chờ duyệt”.',
    dean: 'Việc của cả Khoa xếp theo trạng thái. Nhìn cột “Chờ duyệt” để biết việc nào đang chờ.',
  } },
  '/tasks/calendar': { title: 'Lịch Khoa', text: 'Việc hiện trên lịch theo hạn. Bấm vào một ngày hoặc một việc để xem chi tiết.' },
  '/tasks/timeline': { title: 'Timeline', text: 'Mỗi việc là một thanh từ ngày bắt đầu tới hạn. Dùng để thấy việc nào chồng nhau hoặc sắp tới hạn.' },
  '/docs': { title: 'Tài liệu', text: 'Nơi ghi chú về cách lưu tài liệu. App lưu liên kết Google Drive trong từng việc, không lưu tệp.' },
  '/settings': { title: 'Cấu hình', text: 'Thiết lập cho cả Khoa: nhân sự, đơn vị và Ban, ủy quyền, loại việc, quy trình duyệt.', byRole: {
    dean: 'Nơi bạn thêm nhân sự bằng danh sách email, lập Ban mới, ủy quyền cho thành viên và chỉnh quy trình duyệt.',
  } },
  '/manage/overview': { title: 'Tổng quan', text: 'Số việc đang chạy, quá hạn, hoàn thành và tiến độ từng đơn vị trong một màn hình.' },
  '/manage/approvals': { title: 'Chờ duyệt', text: 'Các việc đã nộp và đang chờ bạn quyết định: duyệt hoàn thành hoặc trả lại kèm lý do.', byRole: {
    head: 'Việc trong đơn vị bạn đã nộp. Bạn duyệt hoàn thành, trả lại, hoặc chuyển lên Chủ nhiệm khoa nếu vượt thẩm quyền.',
    dean: 'Chỉ những việc Trưởng đơn vị chuyển lên hoặc việc bạn là người duyệt.',
  } },
  '/manage/assign': { title: 'Giao công việc', text: 'Giao một việc cho nhiều người hoặc nhiều đơn vị cùng lúc, thay vì tạo từng việc.' },
  '/manage/risks': { title: 'Cảnh báo quá hạn', text: 'Việc đã quá hạn hoặc sắp quá hạn mà tiến độ còn thấp. Bấm “Tạo lời nhắc” để nhắc người phụ trách.' },
  '/manage/units': { title: 'Tiến độ đơn vị', text: 'So sánh tiến độ giữa các bộ môn, ban: bao nhiêu việc xong, đang làm, quá hạn.' },
  '/manage/reports': { title: 'Báo cáo & xuất file', text: 'Chọn khoảng thời gian rồi xuất danh sách việc và tiến độ ra file Excel.' },
  '/goals': { title: 'Mục tiêu', text: 'Mục tiêu của Khoa chia thành kết quả chính có chỉ tiêu. Việc liên kết vào mục tiêu sẽ tự tính phần trăm đạt được.' },
  '/manage/workload': { title: 'Khối lượng công việc', text: 'Mỗi người đang gánh bao nhiêu việc: ô xanh còn rảnh, vàng vừa đủ, đỏ quá tải. Dùng để chia việc đều hơn.' },
  '/manage/time': { title: 'Giờ công', text: 'Tổng thời gian mọi người đã ghi cho công việc, theo người và theo loại việc. Có xuất CSV.' },
  '/manage/trends': { title: 'Xu hướng', text: 'Biểu đồ số việc còn lại theo thời gian (burndown) và ảnh chụp tình trạng từng tuần.' },
  create: { title: 'Tạo việc', text: 'Bấm để tạo một việc mới: tên, loại việc, người phụ trách và hạn.', byRole: {
    member: 'Bấm để tạo một việc cho chính bạn hoặc ghi lại việc bạn đang làm.',
  } },
  theme: { title: 'Sáng / Tối', text: 'Gạt để đổi giao diện sáng hoặc tối. Lựa chọn được lưu theo tài khoản.' },
  bell: { title: 'Thông báo', text: 'Việc mới được giao, việc cần duyệt, lời nhắc và nhắc hạn xuất hiện ở đây. Chấm đỏ nghĩa là có tin chưa đọc.' },
  account: { title: 'Tài khoản', text: 'Đổi màu giao diện, mở Hồ sơ cá nhân (đổi tên, mật khẩu) và đăng xuất.' },
};

export interface TourStep { key: string; title: string; text: string }

/** Ghép các mục đang hiện trên màn hình (theo thứ tự xuất hiện) với lời giải thích đúng vai trò. */
export function buildTour(keys: string[], role: GuideRole): TourStep[] {
  const seen = new Set<string>();
  const out: TourStep[] = [];
  for (const k of keys) {
    const t = TOUR[k];
    if (!t || seen.has(k)) continue;
    seen.add(k);
    out.push({ key: k, title: t.title, text: t.byRole?.[role] ?? t.text });
  }
  return out;
}
