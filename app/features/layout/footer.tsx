import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Link } from "react-router";
import { StarMark, VietnamFlag } from "~/shared/components/brand";
import { PRIMARY_NAV, REGION_NAV } from "./nav-items";

export function Footer() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], ["8%", "-4%"]);

  return (
    <footer ref={ref} className="fixed-tone grain relative mt-24 overflow-hidden bg-lacquer dark:border-t dark:border-white/[0.06] pt-20 pb-32 text-paper lg:pb-12">
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <VietnamFlag className="w-12" wave />
              <p className="display text-3xl">
                Ẩm thực <span className="display-italic text-turmeric-300">Việt Nam</span>
              </p>
            </div>
            <p className="mt-6 max-w-sm text-lg leading-relaxed text-paper/70">
              Mỗi ngày một món ngon, mỗi vùng một hương vị. Không chỉ giúp bạn biết hôm nay ăn gì, mà còn giúp bạn khám phá cả một nền ẩm thực.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 md:col-span-7 md:grid-cols-3">
            <FooterCol title="Khám phá" links={[{ to: "/", label: "Trang chủ" }, ...PRIMARY_NAV]} />
            <FooterCol title="Ba miền" links={REGION_NAV} />
            <div>
              <p className="eyebrow mb-4 text-paper/45">Của bạn</p>
              <ul className="space-y-2.5 text-paper/80">
                <li><Link className="hover:text-turmeric-300" to="/yeu-thich">Món yêu thích</Link></li>
                <li><Link className="hover:text-turmeric-300" to="/yeu-thich?tab=hanh-trinh">Hành trình đã lưu</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div aria-hidden className="pointer-events-none my-16 select-none overflow-hidden md:my-20">
          <motion.p style={{ x }} className="display flex items-center gap-[0.15em] text-[18vw] leading-none whitespace-nowrap text-paper/[0.06]">
            Hôm nay ăn gì <StarMark className="inline w-[0.5em] text-matcha-300/60" /> Hôm nay ăn gì
          </motion.p>
        </div>

        <div className="grid gap-6 border-t border-paper/10 pt-8 text-xs leading-relaxed text-paper/50 md:grid-cols-2">
          <p>
            Ảnh món ăn từ{" "}
            <a className="underline hover:text-paper" href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">Wikimedia Commons</a>{" "}
            theo giấy phép của từng tác giả (ghi rõ tại trang chi tiết món). Ranh giới hành chính dựa trên GADM 4.1, gộp theo Nghị quyết 202/2025/QH15 (34 tỉnh, thành phố). Địa điểm ăn uống: ©{" "}
            <a className="underline hover:text-paper" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.
          </p>
          <p className="md:text-right">
            Giá chỉ mang tính tham khảo, có thể thay đổi theo địa điểm và thời gian. Dữ liệu cá nhân (yêu thích, hành trình) chỉ lưu trên trình duyệt của bạn.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-paper/10 pt-6 text-sm text-paper/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Ẩm thực Việt Nam</p>
          <p>
            Thực hiện bởi <span className="font-semibold text-matcha-300">Nguyễn Hữu Nhân</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <p className="eyebrow mb-4 text-paper/45">{title}</p>
      <ul className="space-y-2.5 text-paper/80">
        {links.map((l) => (
          <li key={l.to}>
            <Link className="transition-colors hover:text-turmeric-300" to={l.to}>
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
