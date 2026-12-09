import { useState } from "react";
import { useClient, type DocumentActionComponent } from "sanity";
import { apiVersion } from "../env";

// «Μετάφραση στα αγγλικά (DeepL)»: συμπληρώνει τα αγγλικά πεδία στο πρόχειρο.
// Μετά ελέγχετε το αποτέλεσμα και πατάτε Publish.
//
// Ασφάλεια: το κουμπί γράφει πρώτα ένα «αίτημα» στο έγγραφο με τα δικαιώματα του
// χρήστη του Studio. Ο server μεταφράζει μόνο έγγραφα με πρόσφατο αίτημα, οπότε
// κανείς έξω από το Studio δεν μπορεί να ξοδέψει τη συνδρομή DeepL.
export const TranslateAction: DocumentActionComponent = (props) => {
  const client = useClient({ apiVersion });
  const [busy, setBusy] = useState(false);
  const source = (props.draft || props.published) as Record<string, unknown> | null;

  return {
    label: busy ? "Μετάφραση…" : "Μετάφραση στα αγγλικά (DeepL)",
    tone: "primary",
    disabled: !source || busy,
    onHandle: async () => {
      if (!source) return;
      if (
        (source.nameEn || source.titleEn) &&
        !confirm("Υπάρχει ήδη αγγλική μετάφραση. Να αντικατασταθεί με νέα από το DeepL;")
      ) {
        props.onComplete();
        return;
      }
      setBusy(true);
      try {
        const id = props.id.replace(/^drafts\./, "");
        const draftId = `drafts.${id}`;
        const tx = client.transaction();
        if (!props.draft && props.published) tx.createIfNotExists({ ...props.published, _id: draftId });
        tx.patch(draftId, (p) => p.set({ translationRequestedAt: new Date().toISOString() }));
        await tx.commit();

        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        if (!data.count) alert("Δεν βρέθηκε ελληνικό κείμενο για μετάφραση.");
      } catch (err) {
        alert(`Η μετάφραση απέτυχε: ${(err as Error).message}`);
      } finally {
        setBusy(false);
        props.onComplete();
      }
    },
  };
};
