import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Όλα εκτός από API, Studio, αρχεία Next.js και στατικά αρχεία (με τελεία στο όνομα)
  matcher: ["/((?!api|studio|_next|_vercel|.*\\..*).*)"],
};
