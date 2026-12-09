import "server-only";
import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "../env";

// Ο μοναδικός client του site. Τρέχει ΜΟΝΟ στον server (το "server-only"
// σπάει το build αν κάποιος τον εισάγει σε client component), με το token
// του .env.local. Έτσι το dataset μπορεί να γίνει private και τα στοιχεία
// των πελατών και οι τιμές χονδρικής δεν είναι προσβάσιμα από έξω.
const token = process.env.SANITY_API_WRITE_TOKEN;

export const sanity = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  token,
  perspective: "published",
});

export function assertWriteToken() {
  if (!token) {
    throw new Error("Λείπει το SANITY_API_WRITE_TOKEN από το .env.local");
  }
}
