import type {
  Budget,
  BudgetId,
  CategoryId,
  CollectionId,
  FlavorNote,
  MealTime,
  PlaceCategory,
  RegionId,
} from "~/types";

export const MEAL_TIMES: {
  id: MealTime;
  label: string;
  english: string;
  hours: string;
  /** Local hour range [start, end) used to pick the default meal. */
  range: [number, number];
}[] = [
  { id: "sang", label: "Sáng", english: "Breakfast", hours: "06:00 – 10:00", range: [4, 10] },
  { id: "trua", label: "Trưa", english: "Lunch", hours: "11:00 – 13:30", range: [10, 14] },
  { id: "chieu", label: "Chiều", english: "Afternoon snacks", hours: "14:00 – 17:30", range: [14, 18] },
  { id: "toi", label: "Tối", english: "Dinner", hours: "18:00 – 22:00", range: [18, 28] },
];

export const MEAL_LABEL: Record<MealTime, string> = {
  sang: "Bữa sáng",
  trua: "Bữa trưa",
  chieu: "Bữa chiều",
  toi: "Bữa tối",
};

export const REGION_LABEL: Record<RegionId, string> = {
  bac: "Miền Bắc",
  trung: "Miền Trung",
  nam: "Miền Nam",
};

export const REGION_SLUG: Record<RegionId, string> = {
  bac: "mien-bac",
  trung: "mien-trung",
  nam: "mien-nam",
};

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "mon-nuoc", label: "Món nước" },
  { id: "mon-kho", label: "Món khô" },
  { id: "mon-com", label: "Món cơm" },
  { id: "bun-pho-mi", label: "Bún, phở, mì" },
  { id: "mon-banh", label: "Món bánh" },
  { id: "an-vat", label: "Ăn vặt" },
  { id: "trang-mieng", label: "Tráng miệng" },
  { id: "do-uong", label: "Đồ uống" },
  { id: "lau", label: "Món lẩu" },
  { id: "nuong", label: "Món nướng" },
];

export const CATEGORY_LABEL = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label]),
) as Record<CategoryId, string>;

export const COLLECTIONS: { id: CollectionId; label: string; blurb: string }[] = [
  { id: "noi-tieng", label: "Món ăn nổi tiếng", blurb: "Những cái tên đã đi ra thế giới." },
  { id: "duong-pho", label: "Ẩm thực đường phố", blurb: "Ghế nhựa, vỉa hè và những gánh hàng quen." },
  { id: "dac-san", label: "Đặc sản vùng miền", blurb: "Phải đến tận nơi mới thấy hết vị." },
  { id: "truyen-thong", label: "Món truyền thống", blurb: "Công thức đi qua nhiều thế hệ." },
  { id: "nen-thu", label: "Nên thử ít nhất một lần", blurb: "Danh sách cho chiếc bụng tò mò." },
];

export const FLAVOR_LABEL: Record<FlavorNote, string> = {
  thanh: "Thanh",
  "dam-da": "Đậm đà",
  cay: "Cay",
  chua: "Chua",
  ngot: "Ngọt",
  beo: "Béo",
  "thom-thao-moc": "Thơm rau thơm",
  man: "Mặn mòi",
};

export const BUDGETS: Budget[] = [
  { id: "any", label: "Mọi mức giá", min: 0, max: Number.POSITIVE_INFINITY },
  { id: "duoi-50", label: "Dưới 50.000đ", min: 0, max: 50_000 },
  { id: "50-100", label: "50.000 – 100.000đ", min: 50_000, max: 100_000 },
  { id: "100-200", label: "100.000 – 200.000đ", min: 100_000, max: 200_000 },
  { id: "tren-200", label: "Trên 200.000đ", min: 200_000, max: Number.POSITIVE_INFINITY },
];

export const BUDGET_BY_ID = Object.fromEntries(BUDGETS.map((b) => [b.id, b])) as Record<
  BudgetId,
  Budget
>;

export const PLACE_CATEGORIES: { id: PlaceCategory; label: string }[] = [
  { id: "binh-dan", label: "Quán bình dân" },
  { id: "nha-hang", label: "Nhà hàng" },
  { id: "duong-pho", label: "Đồ ăn đường phố" },
  { id: "ca-phe", label: "Quán cà phê" },
  { id: "an-vat", label: "Đồ ăn vặt" },
];

export const PLACE_CATEGORY_LABEL = Object.fromEntries(
  PLACE_CATEGORIES.map((c) => [c.id, c.label]),
) as Record<PlaceCategory, string>;

export const isRegionId = (v: string | null | undefined): v is RegionId =>
  v === "bac" || v === "trung" || v === "nam";

export const isMealTime = (v: string | null | undefined): v is MealTime =>
  v === "sang" || v === "trua" || v === "chieu" || v === "toi";

export const isBudgetId = (v: string | null | undefined): v is BudgetId =>
  BUDGETS.some((b) => b.id === v);

export const isCategoryId = (v: string | null | undefined): v is CategoryId =>
  CATEGORIES.some((c) => c.id === v);
