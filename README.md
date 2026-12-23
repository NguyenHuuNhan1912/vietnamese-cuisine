# Ẩm thực Việt Nam — Hôm nay ăn gì?

Nền tảng khám phá ẩm thực Việt Nam: gợi ý món theo bữa, bản đồ đặc sản 34 tỉnh thành,
vòng quay chọn món, hành trình ẩm thực một ngày và tìm quán ăn quanh bạn.

## Công nghệ

- React Router (framework mode, **SPA – `ssr: false`**), React 19, TypeScript strict, Vite
- Tailwind CSS v4, Motion (`motion/react`), Lucide icons
- MapLibre GL + GeoJSON ranh giới hành chính
- Không có backend: dữ liệu người dùng lưu `localStorage` (schema có phiên bản)

## Chạy dự án

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build      # xuất ra build/client
npm run snapshot:nhau  # chụp lại dữ liệu quán nhậu Sài Gòn từ OSM → public/data/nhau/
npm start          # phục vụ build/client tại http://localhost:3000 (fallback về index.html)
```

Triển khai: `build/client` là site tĩnh. Mọi host tĩnh đều dùng được, miễn là cấu hình
fallback mọi đường dẫn về `index.html`. Dockerfile đi kèm dùng `npm start`.

## Cấu trúc

```
app/
  data/          dữ liệu món, tỉnh thành (34 đơn vị từ 1/7/2025), ba miền, danh mục, ảnh
  services/      catalog (provider adapter), lọc/sắp xếp, gợi ý món, localStorage, địa điểm OSM
  features/      giao diện theo tính năng (home, discovery, map, nearby, regions, ...)
  shared/        component dùng chung, motion tokens & primitives, hooks, tiện ích
  routes/        các trang
public/geo/      ranh giới 34 tỉnh thành (GeoJSON)
```

## Nguồn dữ liệu

- **Ảnh món ăn**: Wikimedia Commons, chọn thủ công cho từng món, mỗi ảnh chỉ dùng cho một món.
  Tác giả và giấy phép hiển thị ở trang chi tiết món (`app/data/photos.generated.ts`).
  Món chưa có ảnh phù hợp sẽ tự động không hiển thị.
- **Ranh giới hành chính**: GADM 4.1 (63 tỉnh cũ) gộp theo Nghị quyết 202/2025/QH15 thành 34 đơn vị.
- **Địa điểm ăn uống** ("Gần tôi"): OpenStreetMap qua Overpass API, dự phòng Photon (Komoot).
- **Quán nhậu** ("Hôm nay nhậu gì?"): bản chụp dữ liệu OpenStreetMap theo từng quận cũ của TP.HCM
  (`public/data/nhau/`, tạo bằng `npm run snapshot:nhau`), người dùng bấm "Cập nhật mới nhất" để lấy trực tiếp
  qua Overpass. Máy chủ Overpass công cộng hay quá tải nên trang không phụ thuộc vào chúng khi tải.
  Không tạo quán, toạ độ, đánh giá hay giờ mở cửa giả; chỉ hiển thị giờ mở cửa ghi trên OSM.
- **Bản đồ nền**: OpenFreeMap (style Positron) và font glyph của OpenFreeMap.
- Giá món là **giá tham khảo**, có thể khác theo địa điểm và thời gian.

Các dịch vụ trên đều công khai, miễn phí và không cần khoá API. Khi lưu lượng lớn, nên tự
host Overpass/Photon hoặc chuyển sang nhà cung cấp khác bằng cách cài một `PlacesProvider`
mới (`app/services/places/types.ts`) — giao diện không cần đổi.

## Thay nguồn dữ liệu món

`app/services/catalog-service.ts` định nghĩa `CatalogProvider`. Mặc định đọc dữ liệu tĩnh
trong `app/data`; gọi `setCatalogProvider()` để thay bằng API hoặc CMS mà không phải sửa trang.
