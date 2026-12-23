# Ẩm thực Việt Nam — Hôm nay ăn gì?

> Mỗi ngày một món ngon, mỗi vùng một hương vị.
> Không chỉ giúp bạn biết hôm nay ăn gì, mà còn giúp bạn khám phá cả một nền ẩm thực.

**Ẩm thực Việt Nam** là trang web khám phá món ăn Việt theo phong cách tạp chí: chọn bữa, chọn miền, bấm một nút là có món
để ăn. Từ bát phở Hà Nội lúc 6 giờ sáng đến đĩa ốc Vĩnh Khánh lúc 9 giờ tối, mọi món đều có **ảnh thật**, mô tả, nguồn gốc,
giá tham khảo và vị trí trên bản đồ 34 tỉnh, thành phố mới.

Trang chạy hoàn toàn trên trình duyệt: không backend, không tài khoản, không khoá API.

---

## Có gì trong này?

| | Trang | Bạn làm được gì |
|---|---|---|
| 🍜 | **Trang chủ** `/` | Hỏi "Hôm nay ăn gì?" theo bữa (sáng · trưa · chiều · tối), miền và ngân sách, hoặc để trang gợi ý bất ngờ. Gợi ý thay đổi theo giờ hiện tại. |
| 🔎 | **Khám phá** `/kham-pha` | Lọc 122 món theo miền, tỉnh, bữa, danh mục, bộ sưu tập ("Ẩm thực đường phố", "Đặc sản vùng miền"…), ngân sách; tìm kiếm **không dấu vẫn ra** ("bun bo" → *Bún bò Huế*). Bộ lọc lưu trên URL nên gửi link là người nhận thấy đúng kết quả. |
| 🗺️ | **Bản đồ ẩm thực** `/ban-do` | Bản đồ 34 tỉnh, thành phố theo địa giới từ 1/7/2025, tô màu theo ba miền. Bấm tỉnh để xem đặc sản, bật **chế độ 3D** để xem mật độ món. Tìm được cả theo tên tỉnh cũ ("Bình Định" → Gia Lai). |
| 🏮 | **Ba miền** `/mien/:slug` | Mỗi miền một trang riêng: tính cách khẩu vị, các tỉnh, món tiêu biểu. |
| 📍 | **Tỉnh, thành** `/tinh/:slug` | Đặc sản nổi bật, mọi món của tỉnh, tỉnh cũ đã sáp nhập. |
| 🧭 | **Gần tôi** `/gan-toi` | Quán ăn quanh vị trí của bạn, lấy từ OpenStreetMap, lọc theo loại quán, bán kính, hoặc tìm quán có món bạn đang xem. |
| 🎡 | **Vòng quay** `/vong-quay` | Quay chọn món theo cả nước, theo miền, theo bữa hoặc theo ngân sách. Mỗi lần quay là một lượt rút ngẫu nhiên công bằng. |
| 🍻 | **Hôm nay nhậu gì?** `/nhau` | Chọn quận ở Sài Gòn, kiểu nhậu (ốc, lẩu, nướng, dê, bia…), hoặc **gõ tên đường, tên quán** ("Vĩnh Khánh") để tìm khắp 24 quận, huyện. Bấm "Chốt kèo" để trang bốc một quán có thật kèm gợi ý món nên gọi. |
| 🗓️ | **Hành trình** `/hanh-trinh` | Lên lịch ăn trọn một ngày ở một tỉnh: sáng, trưa, chiều, tối. Đổi món, lưu lại, đánh dấu đã thử và chia sẻ. |
| ❤️ | **Yêu thích** `/yeu-thich` | Món yêu thích, món muốn thử, món đã ăn, hành trình đã lưu, giao diện sáng/tối và miền ưu tiên. |
| 🥢 | **Chi tiết món** `/mon/:slug` | Ảnh lớn kèm thư viện ảnh, mô tả, nguồn gốc, nguyên liệu, giá tham khảo, món liên quan, tìm quán và ghi công tác giả ảnh. |

### Gợi ý món có suy nghĩ

Bộ gợi ý (`app/services/recommendation.ts`) chạy hoàn toàn trên trình duyệt:

1. **Tôn trọng tuyệt đối điều kiện bạn chọn.** Không âm thầm nới điều kiện; nếu không còn món nào khớp, trang nói thẳng.
2. **Chấm điểm mềm** trong các món khớp: độ phổ biến, miền bạn ưu tiên, độ giống với món bạn đã thích, và trừ điểm món vừa gợi ý.
3. **Bốc ngẫu nhiên có trọng số**, nên bấm "đổi món khác" vẫn thấy mới mà không ngớ ngẩn.

---

## Trung thực với dữ liệu

Đây là nguyên tắc quan trọng nhất của dự án:

- **Không ảnh minh hoạ giả.** Ảnh món ăn được chọn và duyệt thủ công từ Wikimedia Commons, mỗi ảnh chỉ dùng cho một món,
  kèm tác giả và giấy phép. Món chưa có ảnh phù hợp **tự động ẩn** thay vì mượn ảnh của món khác.
- **Không quán, toạ độ hay đánh giá bịa.** Quán ăn và quán nhậu lấy từ OpenStreetMap. Trang không chấm điểm, không xếp hạng
  và không bao giờ nói "đang mở cửa": chỉ hiển thị giờ mở cửa ghi trên OSM, kèm nhắc rằng giờ có thể đã thay đổi.
- **Giá là giá tham khảo**, luôn được ghi rõ như vậy.
- **Nhậu có trách nhiệm:** trang "Hôm nay nhậu gì?" luôn nhắc *đã uống rượu bia thì không lái xe*.

---

## Thiết kế

- **Màu chủ đạo xanh matcha** tươi và dịu mắt, điểm thêm vàng nghệ và xanh ngọc. Màu đỏ chỉ còn ở lá cờ trên logo.
- **Hai giao diện, cùng một tinh thần:**
  - *Sáng — "Matcha & giấy dó"*: nền trắng ngà như giấy dó, quầng sáng matcha, nghệ, ngọc rất nhẹ.
  - *Tối — "Đêm trà"*: nền đen ánh xanh lá, ánh matcha mờ như hơi trà.
  - Theo cài đặt thiết bị hoặc tự chọn; giao diện được áp dụng **trước khi trang hiện**, nên không bao giờ loé trắng.
- **Hoạ tiết hoa thị**: những vòng tròn đan nhau như trên gốm sứ, chạm gỗ Việt, hiện mờ ở góc trang rồi nhạt dần.
  Hoàn toàn bằng CSS, không tải thêm ảnh.
- **Chữ kiểu tạp chí:** Fraunces cho tiêu đề, Be Vietnam Pro cho nội dung. Dấu tiếng Việt chồng tầng (ầ, ễ, ỗ) đã được căn để
  không bị cắt trong hiệu ứng chữ.
- **Chuyển động có chủ đích** với Motion; tự tắt khi thiết bị bật "giảm chuyển động".
- **Thanh cuộn mảnh**, đổi màu theo giao diện.

---

## Công nghệ

| Phần | Dùng gì |
|---|---|
| Framework | React Router 8 (framework mode, **SPA – `ssr: false`**), React 19 |
| Ngôn ngữ | TypeScript `strict`, không `any` |
| Build | Vite 8 |
| Giao diện | Tailwind CSS v4 (design token bằng `@theme`), Motion, Lucide icons |
| Bản đồ | MapLibre GL 6 + GeoJSON, nền OpenFreeMap (Positron / Dark) |
| Dữ liệu người dùng | `localStorage`, schema có phiên bản và hàm migrate |
| Backend | Không có |

---

## Bắt đầu nhanh

Yêu cầu: **Node.js 22+** (script chụp dữ liệu quán nhậu dùng Node 24 để chạy trực tiếp file TypeScript).

```bash
npm install
npm run dev
```

Mở địa chỉ Vite in ra (mặc định http://localhost:5173).

### Các lệnh

| Lệnh | Việc nó làm |
|---|---|
| `npm run dev` | Máy chủ phát triển, tự tải lại khi sửa code |
| `npm run typecheck` | Sinh type cho route và kiểm tra TypeScript |
| `npm run build` | Build site tĩnh vào `build/client` |
| `npm start` | Phục vụ `build/client` tại http://localhost:3000 (mọi đường dẫn trả về `index.html`) |
| `npm run snapshot:nhau` | Chụp lại dữ liệu quán nhậu TP.HCM từ OpenStreetMap vào `public/data/nhau/` |

### Triển khai

`build/client` là một site tĩnh hoàn chỉnh. Host tĩnh nào cũng dùng được (Netlify, Vercel, Cloudflare Pages, Nginx…),
miễn là cấu hình **mọi đường dẫn fallback về `index.html`**. `Dockerfile` đi kèm build rồi phục vụ bằng `npm start`.

---

## Cấu trúc thư mục

```
app/
  data/            Dữ liệu tĩnh
    foods.seed.ts            món ăn gốc
    foods.seed.regional.ts   đặc sản bổ sung theo tỉnh (sau sáp nhập 2025)
    photos.generated.ts      ảnh Wikimedia Commons cho từng món (tác giả, giấy phép, nguồn)
    provinces.ts             34 tỉnh, thành phố + tỉnh cũ đã sáp nhập + đặc sản nổi bật
    regions.ts, taxonomy.ts  ba miền, bữa ăn, danh mục, bộ sưu tập, hương vị
    nhau.ts                  kiểu nhậu và 24 quận, huyện cũ của TP.HCM
  services/
    catalog-service.ts       CatalogProvider: nguồn dữ liệu món, thay được
    food-query.ts            lọc, sắp xếp, tìm kiếm không dấu
    recommendation.ts        bộ gợi ý món
    storage/user-store.ts    yêu thích, hành trình, cài đặt (localStorage có phiên bản)
    places/                  quán ăn quanh bạn và quán nhậu (OpenStreetMap)
  features/        Giao diện theo tính năng: home, discovery, map, nearby, nhau, roulette, journey…
  shared/          Component dùng chung, motion, hooks, theme, tiện ích
  routes/          Các trang (khai báo trong app/routes.ts)
public/
  geo/             vn-provinces.geojson (34 tỉnh), hcm-districts.geojson (24 quận, huyện cũ)
  data/nhau/       bản chụp quán nhậu theo từng quận
scripts/
  snapshot-nhau.mjs
```

---

## Dữ liệu đến từ đâu

| Dữ liệu | Nguồn | Giấy phép |
|---|---|---|
| Ảnh món ăn | [Wikimedia Commons](https://commons.wikimedia.org), chọn thủ công | Theo từng ảnh, ghi ở trang chi tiết món |
| Ranh giới 34 tỉnh, thành phố | GADM 4.1, gộp theo Nghị quyết 202/2025/QH15 | Theo GADM |
| Ranh giới quận, huyện cũ TP.HCM | [geoBoundaries](https://www.geoboundaries.org) (OCHA ROAP, Chính phủ Việt Nam 2020) | CC BY 3.0 IGO |
| Quán ăn, quán nhậu | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) qua Overpass API, dự phòng Photon (Komoot) | ODbL |
| Bản đồ nền | [OpenFreeMap](https://openfreemap.org) | Theo OpenFreeMap / OpenMapTiles |

### Vì sao quán nhậu dùng bản chụp?

Các máy chủ Overpass công cộng được cả thế giới dùng chung và thường xuyên quá tải: có lúc trả lỗi 502/504, có lúc mất
hơn 20 giây cho một quận. Vì vậy:

- Dữ liệu quán nhậu được **chụp sẵn theo từng quận** (`npm run snapshot:nhau`, một truy vấn cho cả thành phố) và đi kèm
  trang. Mở trang là có danh sách ngay, kèm ngày chụp.
- Người dùng bấm **"Cập nhật mới nhất"** nếu muốn lấy trực tiếp từ OSM. Danh sách cũ vẫn hiện trong lúc chờ và khi máy chủ lỗi.
  Kết quả mới được lưu lại trên trình duyệt.
- Quận nào OSM còn ít dữ liệu, trang gợi ý tìm thêm trên Google Maps thay vì tự thêm quán.

Muốn làm mới bản chụp, chạy `npm run snapshot:nhau` rồi build lại. Xin đừng chạy lệnh này liên tục: đó là tài nguyên chung.

---

## Mở rộng

**Thêm một món ăn**

1. Thêm mục vào `app/data/foods.seed.regional.ts`: tên, mô tả, nguồn gốc, miền, tỉnh, bữa, danh mục, giá tham khảo, nguyên liệu, hương vị.
2. Thêm ảnh thật vào `app/data/photos.generated.ts` với tác giả, giấy phép và link nguồn. Không có ảnh thì món sẽ không hiện.
3. Nếu là đặc sản tiêu biểu, thêm id món vào `specialtyFoodIds` của tỉnh trong `app/data/provinces.ts`.
4. Chạy `npm run typecheck`: TypeScript sẽ báo nếu sai mã tỉnh, bữa hay danh mục.

**Đổi nguồn dữ liệu món.** `app/services/catalog-service.ts` định nghĩa `CatalogProvider`. Mặc định đọc dữ liệu tĩnh
trong `app/data`; gọi `setCatalogProvider()` để chuyển sang API hoặc CMS mà không phải sửa trang nào.

**Đổi nguồn địa điểm.** Cài một `PlacesProvider` mới (`app/services/places/types.ts`), ví dụ Overpass tự host, giao diện giữ nguyên.

**Thêm tỉnh khác cho "Hôm nay nhậu gì?".** Cần ranh giới khu vực (GeoJSON), danh sách khu vực trong `app/data/nhau.ts`
và chạy script chụp dữ liệu cho vùng đó.

---

## Riêng tư

Yêu thích, hành trình và cài đặt **chỉ nằm trên trình duyệt của bạn** (`localStorage`). Trang không có tài khoản và không
gửi dữ liệu cá nhân đi đâu. Vị trí GPS chỉ được hỏi khi bạn bấm nút định vị, và chỉ dùng để tìm quán gần bạn.

---

## Ghi công

Thực hiện bởi **Nguyễn Hữu Nhân**.

Cảm ơn các nhiếp ảnh gia trên Wikimedia Commons, cộng đồng OpenStreetMap, GADM, geoBoundaries và OpenFreeMap. Không có họ,
những bát phở trên trang này chỉ là chữ.
