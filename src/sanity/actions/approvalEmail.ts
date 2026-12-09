import type { DocumentActionComponent } from "sanity";

// Τυλίγει το κανονικό κουμπί «Publish» των πελατών: όταν δημοσιεύετε πελάτη που
// μόλις εγκρίθηκε (το «Έγκριση» ήταν ξετσεκαρισμένο και τώρα είναι τσεκαρισμένο),
// ζητάει από το site να του στείλει email «Ο λογαριασμός σας εγκρίθηκε».
export function withApprovalEmail(Publish: DocumentActionComponent): DocumentActionComponent {
  const Wrapped: DocumentActionComponent = (props) => {
    const result = Publish(props);
    if (!result) return result;
    const draft = props.draft as { isApproved?: boolean } | null;
    const published = props.published as { isApproved?: boolean } | null;
    const becomesApproved = draft?.isApproved === true && published?.isApproved !== true;
    if (!becomesApproved) return result;

    return {
      ...result,
      label: "Publish & email έγκρισης",
      onHandle: () => {
        result.onHandle?.();
        const id = props.id.replace(/^drafts\./, "");
        fetch("/api/account/approved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        }).catch(() => {});
      },
    };
  };
  Wrapped.action = Publish.action;
  return Wrapped;
}
