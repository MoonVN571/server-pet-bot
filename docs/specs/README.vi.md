# Các bản sắp tới

> Trạng thái: bản nháp chờ duyệt, chưa code. Cập nhật 2026-12-23.

- [5.1 Hàng xóm](5.1-neighbors.vi.md)
- [5.2 Gia đình pet](5.2-family.vi.md)
- [6.0 Làng của server](6.0-village.vi.md)

## Tóm tắt

Ba bản này đưa pet ra khỏi nhà: gặp hàng xóm, có con, rồi cùng cả server xây làng. Nên làm theo đúng thứ tự dưới đây, vì bản sau nặng hơn bản trước.

| Bản | Người chơi được gì | Độ khó | Phần nặng nhất |
| --- | --- | --- | --- |
| 5.1 Hàng xóm | Thăm nhà đôi khác, tặng quà, pet kết bạn | Vừa | Quyền riêng tư và chống làm phiền |
| 5.2 Gia đình pet | Nuôi thêm bé con có ngoại hình riêng, có cây gia phả | Vừa đến khó | Vẽ biến thể màu cho 5 loài |
| 6.0 Làng của server | Cả server góp công xây làng, đánh yêu tinh theo mùa | Khó | Cân bằng cho server lớn nhỏ khác nhau |

Cả ba giữ các nguyên tắc sẵn có: không cần tiến trình chạy nền, xu không chuyển được giữa người chơi, không ai bị ping ngoài ý muốn.

**Các điều cần bạn duyệt**

- [ ] 5.1: Cả hai người trong đôi phải đồng ý thì nhà mới mở cho server xem
- [ ] 5.1: Sổ lưu bút chỉ có câu viết sẵn, không cho gõ tự do
- [ ] 5.2: Cho ăn và vuốt ve một lần là cho cả nhà, không phải chăm gấp đôi
- [ ] 5.2: Bé con lớn lên thì ra riêng, nhà chỉ có tối đa 2 pet
- [ ] 6.0: Yêu tinh xuất hiện 4 lần một năm, mỗi lần 7 ngày
- [ ] 6.0: Phần thưởng tính theo việc có tham gia, không theo thứ hạng

## Chia nhánh để ít conflict

Conflict chủ yếu đến từ vài file mà tính năng nào cũng phải sửa: chữ hai ngôn ngữ, `app.ts`, `pages.ts` và bảng emoji. Trước khi làm 5.1, tách các file này theo tính năng trong một commit riêng.

1. Gộp `v5` vào `main` sau khi bạn đã chơi thử
2. Tách chữ thành một file cho mỗi tính năng, và để mỗi tính năng tự khai báo trang, nút, lệnh của nó. Bước này không đổi hành vi của bot
3. Làm `feat/neighbors`, `feat/family`, `feat/village` trên ba nhánh riêng, mỗi nhánh tách từ `main` mới nhất
4. Trong mỗi nhánh, commit theo thứ tự: luật, lưu trữ, use case, hình, panel, tài liệu. Mỗi commit đều qua type check
5. Mỗi nhánh gộp xong thì nhánh còn lại cập nhật theo `main` ngay
