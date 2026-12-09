import { notFound } from "next/navigation";

// Κάθε άγνωστη διεύθυνση δείχνει τη σελίδα 404 με το μενού του site
export default function CatchAll() {
  notFound();
}
