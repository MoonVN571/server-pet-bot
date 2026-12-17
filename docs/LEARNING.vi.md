# Học kiến trúc qua Server Pet Bot

Mỗi ý dưới đây trỏ tới code thật trong repo. Nên mở file song song khi đọc.

## Đi theo một cú bấm nút

Người dùng bấm **Cho ăn**:

1. `presentation/bot.ts` nhận interaction, tách `care:feed:shared` rồi chuyển cho `CareHandler`.
2. `presentation/components/care.ts` đổi sự kiện Discord thành lời gọi `CareForPet.execute(...)`.
3. `application/use-cases/care-for-pet.ts` điều phối: tìm pet, hỏi pet có chịu không, giữ cooldown, lưu lại.
4. `domain/pet.ts` quyết định luật: đang dỗi thì không ăn, tăng bao nhiêu điểm, có tiến hóa không.
5. `infrastructure/mongo/repositories.ts` ghi xuống MongoDB.
6. Kết quả quay về nút bấm, `panels/pet-panel.ts` dựng panel mới.

Đọc theo thứ tự này một lần là nắm được cả dự án.

## Clean Architecture

Quy tắc duy nhất phải nhớ: **code lớp trong không biết gì về lớp ngoài**. `domain/pet.ts` không import discord.js hay mongodb, nên test luật chơi mà không cần bot hay database.

Use case vẫn cần lưu dữ liệu, vậy nó gọi MongoDB kiểu gì? Nó khai báo interface trong `application/ports.ts`, còn lớp ngoài viết class thực hiện interface đó. `main.ts` ghép hai bên lại.

`test/architecture.test.ts` tự kiểm tra quy tắc. Thử import `discord.js` vào `domain/pet.ts` rồi chạy `npm test` xem sao.

## OOP

| Ý | Xem ở đâu |
| --- | --- |
| Đóng gói | `Pet` giữ `data` là private. Bên ngoài không gán `pet.fullness = 100` được, phải qua `apply()` |
| Trừu tượng | Use case chỉ biết `PetRepository`, không biết MongoDB |
| Đa hình | `Bot` gọi `command.execute()` mà không cần biết đó là lệnh nào |
| Kế thừa | Cố ý không dùng. Ghép các object nhỏ lại dễ đổi hơn một cây class |

## SOLID

| Nguyên tắc | Trong dự án | Nếu làm ngược lại |
| --- | --- | --- |
| **S**ingle Responsibility | `Pet` giữ luật, các file trong `panels/` dựng tin nhắn, repository lưu dữ liệu | Đổi màu panel mà phải sửa file chứa luật chơi |
| **O**pen/Closed | Thêm lệnh là thêm một class và một dòng trong `main.ts` | `bot.ts` thành một chuỗi `if` dài mãi |
| **L**iskov Substitution | Repository trong RAM và repository MongoDB chạy chung một bộ test ở `use-cases.test.ts` | Test qua với bản giả nhưng hỏng với bản thật |
| **I**nterface Segregation | Ba repository nhỏ. `RenamePet` không hề thấy `MemberRepository` | Một `Database` 20 hàm, test nào cũng phải giả hết |
| **D**ependency Inversion | Interface nằm ở `application`, MongoDB phải theo nó | Đổi database là phải sửa luật chơi |

## Những chỗ cố ý làm đơn giản

Kiến trúc nên vừa với dự án. Mấy thứ này không có vì chưa cần:

- **DI container:** `main.ts` ghép tay, nhìn là hiểu.
- **Interface cho `PanelKit`, `PetChannel`:** mới có một bản cài đặt, chưa cần interface.
- **`GetLeaderboard` không qua mutex:** nó chỉ đọc.
- **`PetCommand` gọi thẳng `PetFinder`:** bọc thêm use case thì cũng chỉ chuyển tiếp lời gọi.

Đánh đổi của Clean Architecture cũng có thật: nhiều file hơn, và phải nhảy qua vài lớp mới thấy hết một tính năng. Bot hai, ba lệnh thì không đáng.

## Bài tập, từ dễ tới khó

1. Thêm một câu nói cho pet lúc đói, đủ hai ngôn ngữ.
2. Thêm sự kiện mới. Để ý TypeScript báo thiếu ở đâu.
3. Thêm hành động **Tắm** (+5 vui, +5 XP, cooldown 2 giờ). Lớp nào phải đổi, lớp nào không?
4. Viết test trước rồi mới code: pet no trên 95 thì từ chối ăn thêm.
5. Thêm một món đồ mới vào tủ: khai báo ở `domain/wardrobe.ts`, vẽ ở `art/items.ts`. Test nào tự bắt lỗi nếu bạn quên?
6. Thêm lệnh `/stats` đếm số pet của server. Bạn cần thêm hàm nào vào `ports.ts`?
7. Viết một `PetRepository` lưu ra file JSON và cho nó chạy qua `use-cases.test.ts`.

## Câu hỏi tự kiểm tra

- Vì sao `now` được truyền vào thay vì gọi `Date.now()` trong `Pet`?
- Hai người bấm **Cho ăn** cùng lúc thì chuyện gì xảy ra? Bỏ `KeyedMutex` thì sao?
- `ImproveHome` trừ xu trước rồi mới nâng cấp. Làm ngược lại thì lúc bot sập giữa chừng sẽ ra sao?
- Vì sao panel nằm ở `presentation` nhưng giá tiền lại nằm ở `domain`?
- Vì sao emoji nằm ở `presentation` mà không nằm ở `domain/stage.ts`?
- Vì sao `PlayEvent.join` lưu guild trước rồi mới lưu pet?
