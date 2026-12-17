# Pét Phường: spec bot nuôi pet Discord v1

Mỗi server Discord nuôi chung một con pet: chat thì nó no và lớn, im lặng thì nó đói, dỗi rồi bỏ nhà đi. Pet không bao giờ chết.

## Chỉ số

| Chỉ số | Khoảng | Lúc mới nhận | Khi thức | Khi ngủ (0h-6h) |
| --- | --- | --- | --- | --- |
| No | 0-100 | 80 | Giảm 4/giờ | Không giảm |
| Vui | 0-100 | 80 | Giảm 3/giờ | Giảm 1,5/giờ |
| XP | Từ 0 | 0 | Chỉ tăng | Chỉ tăng |

Giờ ngủ tính theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`). Chỉ số tính theo thời gian đã trôi qua, nên bot tắt rồi bật lại vẫn đúng.

## Tiến hóa

| Giai đoạn | XP cần đạt |
| --- | --- |
| Trứng | 0 |
| Bé | 100 |
| Choai | 500 |
| Trưởng thành | 2.000 |
| Huyền thoại | 10.000 |

Mỗi lần lên giai đoạn, bot báo trong kênh của pet. Bản này dùng emoji, chưa có ảnh.

## Cách chăm

| Hành động | No | Vui | XP | Cooldown mỗi người |
| --- | --- | --- | --- | --- |
| Chat ở bất kỳ kênh nào bot thấy | +1 | 0 | +1 | 60 giây |
| Nút Cho ăn | +15 | 0 | +5 | 1 giờ |
| Nút Vuốt ve | 0 | +10 | +3 | 30 phút |

Tin nhắn của bot không được tính. Cooldown được lưu lại, không mất khi khởi động lại.

## Trạng thái

Nếu nhiều điều kiện cùng đúng, pet hiện trạng thái đứng trước trong danh sách:

1. **Bỏ nhà đi** (no về 0): chỉ số đứng yên, chat và các nút chăm không có tác dụng. Đủ số người khác nhau bấm nút Dỗ về thì pet quay lại với 40 no, 40 vui.
2. **Đói** (no dưới 25): cần cho ăn.
3. **Dỗi** (vui dưới 25): từ chối ăn tới khi được vuốt ve lên 25. Lần bị từ chối không tính cooldown.
4. **Ngủ** (0h-6h): vẫn cho ăn và vuốt ve được.
5. **Bình thường**.

Vừa đói vừa dỗi thì pet hiện là đói nhưng vẫn không chịu ăn, và bot nói rõ là phải vuốt ve trước.

## Lệnh

| Lệnh | Việc làm | Quyền cần có |
| --- | --- | --- |
| `/nhanpet ten kenh [songuoidove]` | Tạo pet, mỗi server một con. Kênh cũ bị xóa thì chạy lại để dời pet sang kênh mới, chỉ số giữ nguyên. Số người dỗ về từ 1 đến 5, mặc định 3 | Manage Server |
| `/pet` | Xem trạng thái, giai đoạn, chỉ số và các nút chăm | Ai cũng dùng được |
| `/toppet` | Top 10 người góp nhiều XP nhất | Ai cũng dùng được |
| `/doiten ten` | Đổi tên pet | Manage Server |

Tên pet dài 1-20 ký tự. Bot không ping ai, kể cả khi tên chứa mention.

## Tên kênh của pet

Tên kênh đổi theo trạng thái, ví dụ `mochi-đói-quá`. Bot chỉ đổi khi trạng thái thay đổi và lần đổi trước đã cách ít nhất 10 phút, vì Discord giới hạn đổi tên kênh rất gắt. Đổi lỗi hoặc kênh bị xóa thì bot vẫn chạy tiếp.

## Kỹ thuật

- **Nền tảng:** TypeScript, discord.js v14, Node 22.13 trở lên
- **Lưu trữ:** MongoDB, dùng driver chính thức, database riêng tên `server_pet_bot`
- **Intent:** Guilds và GuildMessages, không đọc nội dung tin nhắn
- **Quyền của bot:** View Channel, Send Messages, Embed Links, Manage Channels
- **Biến môi trường:** `DISCORD_TOKEN`, `MONGODB_URI`

## Deploy trên Railway

Railway tự deploy mỗi khi có push lên nhánh mặc định của repo.

- **Cấu hình deploy:** có `railway.json` với lệnh chạy `npm start`, tự chạy lại khi lỗi, đúng 1 replica
- **Phiên bản Node:** khai báo trong `engines` của `package.json`
- **Gói chạy production:** mọi gói mà `npm start` cần, kể cả `tsx`, nằm trong `dependencies`
- **Kiểu chạy:** worker, không mở cổng HTTP và không đặt healthcheck HTTP
- **Biến môi trường:** đặt trong Railway. File `.env` chỉ dùng ở máy local, không bắt buộc phải có và không được commit
- **Khởi động:** tự đăng ký slash command, thiếu biến thì báo rõ tên biến rồi thoát
- **Tắt:** nhận SIGTERM thì ngắt Discord, đóng MongoDB rồi thoát
- **Dữ liệu:** không ghi gì xuống ổ đĩa, tất cả nằm trong MongoDB

## Điều kiện nghiệm thu

Kiểm tra trước khi giao:

- [ ] Typecheck không lỗi
- [ ] Test giảm chỉ số qua mốc ngủ và thức
- [ ] Test cooldown và từ chối ăn khi dỗi
- [ ] Test bỏ nhà đi và dỗ về với đủ số người khác nhau
- [ ] Test tiến hóa và dữ liệu còn nguyên sau khi kết nối lại MongoDB

Kiểm tra với token thật:

- [ ] Bốn lệnh và các nút chạy trên Discord
- [ ] Tên kênh đổi theo trạng thái

## Chưa làm trong v1

Shop, đồ trang trí, nhiều pet trong một server, pet đánh nhau và ảnh riêng để lại cho bản sau.
