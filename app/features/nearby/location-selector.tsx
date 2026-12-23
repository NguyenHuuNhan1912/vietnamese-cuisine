import { ChevronDown } from "lucide-react";
import type { Province } from "~/types";
import { REGION_LABEL } from "~/data/taxonomy";
import { cx } from "~/shared/utils/format";

/** Accessible province picker grouped by region (native select for reliability on mobile). */
export function LocationSelector({
  provinces,
  value,
  onSelect,
  placeholder = "Chọn tỉnh/thành phố…",
  className,
}: {
  provinces: Province[];
  value?: string | null;
  onSelect: (p: Province) => void;
  placeholder?: string;
  className?: string;
}) {
  const groups = (["bac", "trung", "nam"] as const).map((r) => ({
    region: r,
    items: provinces.filter((p) => p.region === r).sort((a, b) => a.name.localeCompare(b.name, "vi")),
  }));
  return (
    <label className={cx("relative flex items-center rounded-2xl bg-paper ring-1 ring-line focus-within:ring-2 focus-within:ring-matcha-500", className)}>
      <span className="sr-only">Tỉnh/thành phố</span>
      <select
        value={value ?? ""}
        onChange={(e) => {
          const p = provinces.find((x) => x.id === e.target.value);
          if (p) onSelect(p);
        }}
        className="h-12 w-full cursor-pointer appearance-none rounded-2xl bg-transparent pr-10 pl-4 text-sm font-medium outline-none"
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {groups.map((g) => (
          <optgroup key={g.region} label={REGION_LABEL[g.region]}>
            {g.items.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-4 text-ink-mute" />
    </label>
  );
}
