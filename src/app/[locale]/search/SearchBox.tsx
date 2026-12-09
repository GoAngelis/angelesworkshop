"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";

// Πεδίο αναζήτησης που ενημερώνει το ?q= στη διεύθυνση (ο server κάνει την αναζήτηση)
export default function SearchBox({
  initial,
  className,
  inputClassName,
  placeholder,
}: {
  initial: string;
  className?: string;
  inputClassName?: string;
  placeholder: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const q = value.trim();
    if (q === initial) return;
    const timer = setTimeout(() => {
      startTransition(() => router.replace(q ? `/search?q=${encodeURIComponent(q)}` : "/search"));
    }, 400);
    return () => clearTimeout(timer);
  }, [value, initial, router]);

  return (
    <div className={className}>
      <input
        type="text"
        className={inputClassName}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        style={{ opacity: pending ? 0.7 : 1 }}
      />
    </div>
  );
}
