import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import type { BudgetId, CategoryId, CollectionId, MealTime, Province, RegionId } from "~/types";
import { BUDGETS, CATEGORIES, COLLECTIONS, MEAL_TIMES, REGION_LABEL } from "~/data/taxonomy";
import { LocationSelector } from "~/features/nearby/location-selector";
import { SORTS, type FoodFilter, type FoodSort } from "~/services/food-query";
import { Chip } from "~/shared/components/ui";

export interface FilterValue extends FoodFilter {
  sort: FoodSort;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line/70 py-5 first:pt-0 last:border-0">
      <legend className="eyebrow mb-3 text-ink-mute">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Filter controls shared by the desktop sidebar and the mobile bottom sheet. */
export function FoodFilters({
  value,
  onChange,
  provinces,
  counts,
}: {
  value: FilterValue;
  onChange: (patch: Partial<FilterValue>) => void;
  provinces: Province[];
  counts: { region: Record<RegionId, number>; meal: Record<MealTime, number> };
}) {
  const visibleProvinces = value.region ? provinces.filter((p) => p.region === value.region) : provinces;
  return (
    <div>
      <Group title="Miền">
        <Chip active={!value.region} onClick={() => onChange({ region: null })}>Tất cả</Chip>
        {(["bac", "trung", "nam"] as RegionId[]).map((r) => (
          <Chip
            key={r}
            active={value.region === r}
            onClick={() => {
              const keepProvince = value.province && provinces.find((p) => p.id === value.province)?.region === r;
              onChange({ region: value.region === r ? null : r, province: keepProvince ? value.province : null });
            }}
          >
            {REGION_LABEL[r]} <span className="opacity-50">{counts.region[r]}</span>
          </Chip>
        ))}
      </Group>

      <Group title="Tỉnh / thành phố">
        <div className="flex w-full items-center gap-2">
          <LocationSelector
            provinces={visibleProvinces}
            value={value.province}
            onSelect={(p) => onChange({ province: p.id, region: p.region })}
            placeholder="Tất cả tỉnh thành"
            className="flex-1"
          />
          {value.province && (
            <button type="button" onClick={() => onChange({ province: null })} className="text-sm font-medium text-matcha-600 hover:underline">
              Bỏ chọn
            </button>
          )}
        </div>
      </Group>

      <Group title="Bữa ăn">
        <Chip active={!value.meal} onClick={() => onChange({ meal: null })}>Bất kỳ</Chip>
        {MEAL_TIMES.map((m) => (
          <Chip key={m.id} active={value.meal === m.id} onClick={() => onChange({ meal: value.meal === m.id ? null : (m.id as MealTime) })}>
            {m.label} <span className="opacity-50">{counts.meal[m.id]}</span>
          </Chip>
        ))}
      </Group>

      <Group title="Danh mục">
        <Chip active={!value.category} onClick={() => onChange({ category: null })}>Tất cả</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} active={value.category === c.id} onClick={() => onChange({ category: value.category === c.id ? null : (c.id as CategoryId) })}>
            {c.label}
          </Chip>
        ))}
      </Group>

      <Group title="Bộ sưu tập">
        <Chip active={!value.collection} onClick={() => onChange({ collection: null })}>Tất cả</Chip>
        {COLLECTIONS.map((c) => (
          <Chip key={c.id} active={value.collection === c.id} onClick={() => onChange({ collection: value.collection === c.id ? null : (c.id as CollectionId) })}>
            {c.label}
          </Chip>
        ))}
      </Group>

      <Group title="Ngân sách (giá tham khảo / phần)">
        {BUDGETS.map((b) => (
          <Chip key={b.id} active={(value.budget ?? "any") === b.id} onClick={() => onChange({ budget: b.id as BudgetId })}>
            {b.label}
          </Chip>
        ))}
      </Group>
    </div>
  );
}

export function SortSelect({ value, onChange }: { value: FoodSort; onChange: (s: FoodSort) => void }) {
  return (
    <label className="relative inline-flex items-center gap-2 rounded-full bg-paper-2 py-1 pr-3 pl-4 text-sm ring-1 ring-line/70 focus-within:ring-matcha-500">
      <span className="text-ink-mute">Sắp xếp</span>
      <select value={value} onChange={(e) => onChange(e.target.value as FoodSort)} className="h-9 cursor-pointer appearance-none bg-transparent pr-6 font-semibold outline-none">
        {SORTS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 text-ink-mute" />
    </label>
  );
}
