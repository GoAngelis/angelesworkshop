import { type SchemaTypeDefinition } from "sanity";
import { product } from "./product";
import { variant } from "./variant";
import { category } from "./category";
import { user } from "./user";
import { order } from "./order";
import { shippingZone } from "./shippingZone";
import { shopSettings } from "./shopSettings";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, variant, category, user, order, shippingZone, shopSettings],
};
