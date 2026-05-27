import { type SchemaTypeDefinition } from 'sanity'
import { product } from './product'
import { category } from './category'
import { order } from './order'
import { variant } from './variant' 
import { user } from './user' // <--- 1. Προσθήκη του import για τον χρήστη

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, category, order, variant, user], // <--- 2. Προσθήκη του user στον πίνακα
}