"use client";

import { usePathname, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";

// Αλλάζει το ?sort= στη διεύθυνση· η ταξινόμηση γίνεται στον server
export default function SortSelect({
  value,
  options,
  label,
  className,
  wrapperClassName,
}: {
  value: string;
  options: { value: string; label: string }[];
  label: string;
  className?: string;
  wrapperClassName?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const change = (next: string) => {
    const query = Object.fromEntries(searchParams.entries());
    if (next === "az") delete query.sort;
    else query.sort = next;
    router.replace({ pathname, query }, { scroll: false });
  };

  return (
    <label className={wrapperClassName}>
      {label}
      <select className={className} value={value} onChange={(e) => change(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
