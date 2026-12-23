# Học kiến trúc qua Server Pet Bot

Mỗi ý dưới đây trỏ tới code thật trong repo. Nên mở file song song khi đọc.

## Đi theo một cú bấm nút

Người dùng bấm **Cho ăn** trên pet đôi:

1. `presentation/bot.ts` nhận interaction, tách id `care:feed:<id của đôi>` rồi chuyển cho `CareHandler`.
2. `presentation/components/pet.ts` đổi sự kiện Discord thành lời gọi `CareForPet.execute(...)`.
3. `application/households.ts` tìm "nhà nuôi", kiểm tra người này có quyền không, khóa lại để hai người không ghi đè nhau.
4. `application/use-cases/care-for-pet.ts` điều phối: hỏi pet có chịu không, xem cooldown, cộng xu, ghi nhật ký.
5. `domain/pet.ts` quyết định luật: đang dỗi thì không ăn, tăng bao nhiêu điểm, có tiến hóa không.
6. `infrastructure/mongo/repositories.ts` ghi xuống MongoDB.
7. `panels/pet-panel.ts` dựng lại panel với kết quả mới.

Đọc theo thứ tự này một lần là nắm được cả dự án.

## Clean Architecture

Quy tắc duy nhất phải nhớ: **code lớp trong không biết gì về lớp ngoài**. `domain/pet.ts` không import discord.js hay mongodb, nên test luật chơi mà không cần bot hay database.

Use case vẫn cần lưu dữ liệu, vậy nó gọi MongoDB kiểu gì? Nó khai báo interface trong `application/ports.ts`, còn lớp ngoài viết class thực hiện interface đó. `app.ts` ghép hai bên lại.

`test/architecture.test.ts` tự kiểm tra quy tắc. Thử import `discord.js` vào `domain/pet.ts` rồi chạy `npm test` xem sao.

## OOP

| Ý | Xem ở đâu |
| --- | --- |
| Đóng gói | `Pet` giữ `data` là private. Bên ngoài không gán `pet.fullness = 100` được, phải qua `apply()` |
| Trừu tượng | `Household` nói "trả xu", không nói trả từ quỹ chung hay từ ví riêng |
| Kế thừa | `CoupleHousehold` và `ServerHousehold` cùng kế thừa `Household`. Chỉ một tầng, vì hai bên thật sự là hai kiểu của một thứ |
| Đa hình | `CareForPet` gọi `home.earn(5)`: pet đôi thì vào quỹ chung, pet server thì vào ví người đó. Không cần `if` |

## SOLID

| Nguyên tắc | Trong dự án | Nếu làm ngược lại |
| --- | --- | --- |
| **S**ingle Responsibility | `Pet` giữ luật, `panels/` dựng tin nhắn, repository lưu dữ liệu | Đổi màu panel mà phải sửa file chứa luật chơi |
| **O**pen/Closed | Thêm lệnh là thêm một mục trong `commands/index.ts` | `bot.ts` thành một chuỗi `if` dài mãi |
| **L**iskov Substitution | Lệnh `/pet` và `.pet` chạy chung code, vì `InteractionContext` và `MessageContext` thay thế nhau được | Mỗi lệnh phải viết hai bản |
| **I**nterface Segregation | Bảy repository nhỏ. `UpdateProfile` chỉ thấy `UserRepository` | Một `Database` 30 hàm, test nào cũng phải giả hết |
| **D**ependency Inversion | Interface nằm ở `application/ports.ts`, MongoDB phải theo nó | Đổi database là phải sửa luật chơi |

## Những chỗ cố ý làm đơn giản

Kiến trúc nên vừa với dự án. Mấy thứ này không có vì chưa cần:

- **DI container:** `app.ts` ghép tay, nhìn là hiểu. Test cũng gọi chính hàm này, chỉ thay database bằng bản trong RAM.
- **Interface cho `PanelKit`:** mới có một bản cài đặt, chưa cần interface.
- **Bộ hẹn giờ:** chỉ số được tính từ thời gian đã trôi qua lúc có người xem, nên không cần chạy ngầm.

Đánh đổi của Clean Architecture cũng có thật: nhiều file hơn, và phải nhảy qua vài lớp mới thấy hết một tính năng. Bot hai, ba lệnh thì không đáng.

## Bài tập, từ dễ tới khó

1. Thêm một câu nói cho pet lúc đói, đủ hai ngôn ngữ.
2. Thêm sự kiện mới. Để ý TypeScript báo thiếu ở đâu.
3. Thêm một món đồ vào tủ: khai báo ở `domain/wardrobe.ts`, vẽ ở `art/items.ts`.
4. Viết test trước rồi mới code: pet no trên 95 thì từ chối ăn thêm.
5. Thêm hành động **Tắm** (+5 vui, +5 XP, cooldown 2 giờ). Lớp nào phải đổi, lớp nào không?
6. Đọc `domain/bond.ts` (chuỗi ngày của bản 4.1). Thêm mốc quà 50 ngày, viết test trước. Vì sao `Bond` không tự gọi `Date.now()`?
7. Đọc `domain/journey.ts` và `use-cases/travel.ts`. Vì sao ảnh được lưu trước cặp đôi, và vì sao hai người đón pet cùng lúc chỉ nhận quà một lần?
7. Viết một `PetRepository` lưu ra file JSON và cho nó chạy qua `test/game.test.ts`.

## Câu hỏi tự kiểm tra

- Vì sao `now` được truyền vào thay vì gọi `Date.now()` trong `Pet`?
- Hai người bấm **Cho ăn** cùng lúc thì chuyện gì xảy ra? Bỏ `KeyedMutex` thì sao?
- Vì sao phải lấy khóa theo đúng thứ tự: người dùng trước, rồi mới tới đôi?
- Một người được hai người mời cùng lúc và bấm đồng ý cả hai. Có mấy lớp bảo vệ?
- Vì sao nhật ký chỉ ghi tổng số lượt chat trong ngày mà không ghi giờ?
