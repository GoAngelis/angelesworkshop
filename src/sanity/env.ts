// Ρυθμίσεις σύνδεσης με το Sanity. Διαβάζονται από το .env.local,
// με τις τιμές του υπάρχοντος project ως εφεδρικές.
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "wj3g4ei8";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
export const apiVersion = "2025-05-01";
