# Bàn giao: 2026-12-23

Dành cho phiên tiếp theo trên PC, chạy trong Orca hoặc trực tiếp bằng Claude Code. File này là ảnh chụp tại một thời điểm; khi khác với [STATUS.md](STATUS.md) hoặc code thì tin STATUS và code. Xóa file này khi đã bắt nhịp xong.

## Đang ở đâu

| Nhánh | Bản | Tình trạng |
| --- | --- | --- |
| `main` | 4.4.2 (`08cdb1a`) | Mỗi lần push có thể deploy lên Railway |
| `v5` | 5.0.0 Phiêu lưu và album | Code xong, CI qua, chứa toàn bộ `main`, **chưa gộp** |

Chưa có PR nào được mở. Mọi thay đổi đều đã push, không còn gì nằm riêng ở phiên trước.

## Đã và chưa kiểm tra

- Đã: type check, 69 test, cùng các ván chơi đó với MongoDB 7 trên CI, cài bản production và khởi động tới bước báo thiếu biến môi trường.
- **Chưa, từ bản đầu tới giờ:** Discord thật, deploy trên Railway, chơi bằng hai tài khoản. Đừng báo là "chạy được" trước khi có bằng chứng.

## Chủ dự án đã quyết

- Dự án làm cho vui và để học Clean Architecture, OOP, SOLID. Claude được tự quyết phần lớn thiết kế.
- Pet nuôi theo cặp đôi, thao tác chủ yếu bằng nút (Components V2), slash tiếng Anh, có prefix.
- Không có kênh pet riêng: tin tức hiện ở kênh đang dùng pet.
- Code, commit, tài liệu bằng tiếng Anh, trừ `*.vi.md`. Trả lời chủ dự án bằng tiếng Việt.
- Tính năng lớn làm trên nhánh riêng, commit từng phần nhỏ để ít conflict.
- Spec nằm trong `docs`: luật hiện hành ở `docs/SPEC.md`, bản cũ và bản nháp ở `docs/specs`.

## Đang chờ chủ dự án

- [ ] Chơi thử `v5` trên Discord bằng hai tài khoản, rồi mới gộp vào `main`
- [ ] Duyệt 6 điều trong [specs/README.vi.md](specs/README.vi.md) cho bản 5.1, 5.2 và 6.0. Chưa duyệt thì chưa code
- [ ] Bật **Wait for CI** trong Railway

Bốn lựa chọn của bản 5.0 được làm theo phương án đề xuất, chủ dự án chưa xác nhận từng điều: vẫn chăm được pet khi nó đi xa, không ping khi pet về, địa điểm mở theo độ thân, tối đa 2 chuyến một ngày.

## Việc tiếp theo, theo thứ tự

1. Giúp chạy thử `v5` với **bot và database riêng**. Dùng chung database rồi quay lại `main` thì pet giữ món đồ của bản 5 có thể làm bot cũ lỗi.
2. Sửa lỗi tìm được, rồi gộp `v5` vào `main` khi chủ dự án đồng ý.
3. Tách chữ, trang, nút và lệnh theo từng tính năng trong một commit riêng, không đổi hành vi. Đây là chỗ hay conflict nhất.
4. Làm 5.1, 5.2, 6.0 trên nhánh riêng sau khi được duyệt.
5. Trước 30/1/2027 (đầu mùa Tết): lệnh dev giả lập ngày Tết. Đã đề xuất, chưa được duyệt.

## Chạy trên PC

```
git clone https://github.com/MoonVN571/server-pet-bot.git
cd server-pet-bot
git switch v5
npm ci
npm run typecheck
npm test
```

Cần Node 22.13 trở lên. Đã có sẵn repo thì `git fetch` rồi `git switch v5`. Để chạy bot, chép `.env.example` thành `.env` và điền `DISCORD_TOKEN`, `MONGODB_URI`. Cách cài và vận hành: [README](../README.md), [runbook](../aidlc-docs/operations/runbook.md).

Thử nhanh chuyến đi, với pet mình đang nuôi: `.dev xp 100`, `.dev coins 100`, `/trip`, rồi `.dev trip` cho pet về ngay. Lệnh có dấu chấm cần bật Message Content Intent.

## Khi dùng Orca

Mỗi việc nằm trong một worktree riêng, nên cần để ý:

- Tạo worktree **từ `v5`**, không từ `main`. `main` còn là bản 4.4.2 và chưa có file này.
- Worktree mới chưa có `node_modules` và `.env`: chạy `npm ci`, rồi chép `.env` vào nếu cần chạy bot.
- Chỉ chạy **một** bot cho mỗi token và database. Khóa dữ liệu nằm trong bộ nhớ của một tiến trình, nên hai bot chung database có thể ghi đè nhau và trả lời hai lần.
- Chưa làm bước tách file theo tính năng (việc số 3 ở trên) thì chưa nên cho nhiều agent code song song: chúng sẽ cùng sửa file chữ, `app.ts` và `pages.ts`.

## Ý tưởng đã nêu, chưa chọn

Chủ dự án hỏi thêm tính năng ngày 2026-12-23. Chưa ý nào được duyệt, chưa có spec:

- **Đề xuất làm trước:** câu hỏi mỗi ngày (cả hai trả lời xong mới thấy đáp án của nhau) và thư hẹn ngày mở. Cả hai lưu chữ riêng tư: chỉ hai người xem, xóa được bất cứ lúc nào, tự xóa khi rời đôi.
- Nhỏ: tính cách pet, ngày kỷ niệm tự đặt, danh hiệu.
- Vừa: vườn và nấu ăn, tự trang trí nhà, thêm mini game cho hai người, ảnh tổng kết tháng.
- Theo mùa: Trung thu, Valentine.

Khi được chọn thì viết spec nháp vào `docs/specs` trước, duyệt xong mới code.

## Dễ vấp

- Repo **công khai**: không commit `.env`, token hay chuỗi kết nối.
- `gifenc` là CommonJS, chỉ import mặc định được. Import theo tên qua type check nhưng lỗi lúc chạy.
- Dùng `set -e` khi nối lệnh test với push. Đã có lần push bản hỏng vì lệnh chạy tiếp sau khi test lỗi.
- Vẽ ảnh ở luồng riêng (`art/studio.ts`). Canvas nằm ngoài heap của JavaScript, nên bỏ bước dọn bộ nhớ trong `art/worker.ts` thì RAM vọt lên trên 1 GB.
- Thêm món đồ phải sửa đủ: `domain/wardrobe.ts`, `art/items.ts`, `ITEM_FRAME` trong `art/icons.ts`, `emoji-book.ts`, hai file chữ. Type check sẽ báo chỗ thiếu.
- Sửa hình xong phải chạy `npm run art` và nhìn kết quả trong `assets/`.
- Bản ngày Tết trong `domain/season.ts` chỉ tới năm 2032.
