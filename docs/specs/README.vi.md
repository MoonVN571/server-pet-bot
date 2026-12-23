# Spec theo từng bản

[SPEC.md](../SPEC.md) mô tả đầy đủ bot hiện tại (5.0). Khi cần luật để code, chỉ đọc file đó.

| Bản | Nội dung chính | Trạng thái |
| --- | --- | --- |
| [1.0](1.0-one-pet-per-server.vi.md) | Mỗi server nuôi một pet | Đã thay thế |
| [2.0](2.0-two-modes.md) | Hai chế độ chơi, sự kiện, hai ngôn ngữ | Đã thay thế |
| [3.0](3.0-panels-and-coins.md) | Panel, xu, cổng làng, tủ đồ, nhiệm vụ | Đã thay thế |
| [4.0](4.0-couples.md) | Nuôi pet theo cặp đôi | Đã thay thế |
| [4.1](4.1-bond.md) | Chuỗi ngày, độ thân, kỷ niệm, Đoán ý nhau | Đã thay thế |
| [4.2](4.2-garden-and-ranking.md) | Đổi loài, vườn kỷ niệm, bảng xếp hạng cặp đôi | Đã thay thế |
| [4.3](4.3-tet-and-dice.md) | Tết và bầu cua | Đã thay thế |
| [4.4](4.4-homes.md) | Nhà riêng cho từng loài, sửa lỗi 4.4.1 | Đã thay thế |
| [5.0](../SPEC.md) | Phiêu lưu và album | Hiện tại, nhánh `v5` |
| [5.1](5.1-neighbors.vi.md) | Hàng xóm | Nháp, chờ duyệt |
| [5.2](5.2-family.vi.md) | Gia đình pet | Nháp, chờ duyệt |
| [6.0](6.0-village.vi.md) | Làng của server | Nháp, chờ duyệt |

Khi ra bản mới: chép `SPEC.md` cũ vào thư mục này, rồi mới cập nhật `SPEC.md`.

## Các bản sắp tới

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
