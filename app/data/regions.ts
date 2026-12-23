import type { Region, RegionId } from "~/types";

export const REGIONS: Region[] = [
  {
    id: "bac",
    slug: "mien-bac",
    name: "Miền Bắc",
    shortName: "Bắc",
    headline: "Thanh, tinh và chừng mực",
    intro:
      "Ẩm thực miền Bắc chuộng sự cân bằng: nước dùng trong, vị vừa phải, rau thơm và gia vị dùng để tôn nguyên liệu chứ không lấn át. Bốn mùa rõ rệt nên mâm cơm cũng đổi theo mùa.",
    flavorTraits: [
      {
        title: "Nước dùng trong",
        body: "Phở, bún thang, bánh đa cua đều đặt nặng nồi nước dùng ninh kỹ, trong và ngọt từ xương, tôm, cua.",
      },
      {
        title: "Vị vừa phải",
        body: "Ít ngọt và ít cay hơn so với nhiều vùng khác; chua cay thường được để bên cạnh cho thực khách tự nêm.",
      },
      {
        title: "Theo mùa",
        body: "Mùa thu có cốm, mùa đông có lẩu và món nóng, mùa hè có bún, canh cua và các món thanh mát.",
      },
    ],
    culture:
      "Hà Nội là nơi nhiều món ăn đường phố được định hình: mỗi món thường gắn với một con phố, một gánh hàng và thói quen ăn đúng giờ. Vùng núi phía Bắc góp thêm những món của đồng bào dân tộc như thắng cố, thịt trâu gác bếp hay cơm lam.",
    heroFoodId: "pho-bo",
    featuredFoodIds: ["pho-bo", "bun-cha", "cha-ca-la-vong", "bun-thang", "banh-cuon", "bun-dau-mam-tom"],
  },
  {
    id: "trung",
    slug: "mien-trung",
    name: "Miền Trung",
    shortName: "Trung",
    headline: "Đậm, cay và giàu cá tính",
    intro:
      "Dải đất hẹp nắng gió, nhiều biển và từng là kinh đô, nên miền Trung có cả món dân dã lẫn món cung đình. Vị thường đậm và cay hơn, mắm và ớt có mặt trong gần như mọi bữa ăn.",
    flavorTraits: [
      {
        title: "Cay nồng",
        body: "Ớt tươi, ớt bột, sa tế: từ bún bò Huế đến mì Quảng, vị cay là một phần của bản sắc.",
      },
      {
        title: "Mắm và biển",
        body: "Mắm ruốc, mắm nêm, cá biển và hải sản tạo nên vị mặn mòi đặc trưng của vùng duyên hải.",
      },
      {
        title: "Tinh tế cung đình",
        body: "Huế giữ nhiều món bánh nhỏ xinh như bánh bèo, bánh nậm, bánh lọc: mỗi phần ăn một ít, bày biện cầu kỳ.",
      },
    ],
    culture:
      "Huế mang dấu ấn của ẩm thực cung đình và chay tịnh, Hội An và Đà Nẵng là nơi giao thoa thương cảng, còn dọc duyên hải Nam Trung Bộ là những món từ biển như bún sứa, bún chả cá, nem nướng. Lên Tây Nguyên có cà phê và các món nướng, món ống tre của đồng bào.",
    heroFoodId: "bun-bo-hue",
    featuredFoodIds: ["bun-bo-hue", "mi-quang", "cao-lau", "com-hen", "banh-beo", "banh-nam"],
  },
  {
    id: "nam",
    slug: "mien-nam",
    name: "Miền Nam",
    shortName: "Nam",
    headline: "Phóng khoáng, ngọt và tươi",
    intro:
      "Đất phù sa và sông nước cho miền Nam nguồn rau trái, cá tôm dồi dào. Món ăn thường có vị ngọt từ đường thốt nốt, nước cốt dừa, ăn kèm thật nhiều rau sống và đặc biệt hào phóng.",
    flavorTraits: [
      {
        title: "Ngọt và béo",
        body: "Nước cốt dừa, đường thốt nốt, đường mía có mặt trong cả món mặn lẫn món ngọt.",
      },
      {
        title: "Rổ rau đầy",
        body: "Bánh xèo, lẩu mắm hay bún nước lèo đều đi cùng hàng chục loại rau, nhiều loại hái ngay ven kênh rạch.",
      },
      {
        title: "Giao thoa văn hoá",
        body: "Dấu ấn Hoa, Khmer, Chăm thể hiện rõ: hủ tiếu, phá lấu, bún nước lèo là những ví dụ quen thuộc.",
      },
    ],
    culture:
      "Sài Gòn là thành phố ăn suốt ngày đêm: cơm tấm buổi sáng, bánh tráng trộn buổi chiều, phá lấu và ốc buổi tối. Về miền Tây, ẩm thực gắn với mùa nước nổi, chợ nổi và những món mắm làm từ cá đồng.",
    heroFoodId: "com-tam",
    featuredFoodIds: ["com-tam", "hu-tieu", "banh-xeo", "lau-mam", "bun-mam", "pha-lau"],
  },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<
  RegionId,
  Region
>;
