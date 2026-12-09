import type { StructureResolver } from "sanity/structure";
import { SHOP_SETTINGS_ID } from "./schemaTypes/shopSettings";

// Το μενού στα αριστερά του Studio
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Angeles Workshop")
    .items([
      S.documentTypeListItem("product").title("Προϊόντα"),
      S.listItem()
        .title("Προϊόντα χωρίς αγγλική μετάφραση")
        .child(
          S.documentList()
            .title("Χωρίς αγγλικό όνομα")
            .filter('_type == "product" && !defined(nameEn)'),
        ),
      S.documentTypeListItem("category").title("Κατηγορίες"),
      S.divider(),
      S.listItem()
        .title("Παραγγελίες")
        .child(
          S.list()
            .title("Παραγγελίες")
            .items([
              S.listItem()
                .title("Προς επεξεργασία")
                .child(
                  S.documentList()
                    .title("Πληρωμένες – προς επεξεργασία")
                    .filter('_type == "order" && status == "processing"')
                    .defaultOrdering([{ field: "orderDate", direction: "desc" }]),
                ),
              S.listItem()
                .title("Όλες οι πληρωμένες")
                .child(
                  S.documentList()
                    .title("Πληρωμένες")
                    .filter('_type == "order" && status != "pending_payment"')
                    .defaultOrdering([{ field: "orderDate", direction: "desc" }]),
                ),
              S.listItem()
                .title("Αναμονή πληρωμής (ημιτελείς)")
                .child(
                  S.documentList()
                    .title("Δεν ολοκληρώθηκε η πληρωμή")
                    .filter('_type == "order" && status == "pending_payment"')
                    .defaultOrdering([{ field: "orderDate", direction: "desc" }]),
                ),
            ]),
        ),
      S.listItem()
        .title("B2B Πελάτες")
        .child(
          S.list()
            .title("B2B Πελάτες")
            .items([
              S.listItem()
                .title("Αναμένουν έγκριση")
                .child(
                  S.documentList()
                    .title("Αναμένουν έγκριση")
                    .filter('_type == "user" && isApproved != true')
                    .defaultOrdering([{ field: "_createdAt", direction: "desc" }]),
                ),
              S.documentTypeListItem("user").title("Όλοι οι πελάτες"),
            ]),
        ),
      S.divider(),
      S.documentTypeListItem("shippingZone").title("Ζώνες αποστολής"),
      S.listItem()
        .title("Ρυθμίσεις καταστήματος")
        .child(S.document().schemaType("shopSettings").documentId(SHOP_SETTINGS_ID)),
    ]);
