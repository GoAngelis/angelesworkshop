import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Link / useRouter / usePathname που προσθέτουν μόνα τους το /en όπου χρειάζεται
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
