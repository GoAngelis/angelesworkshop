import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { media } from 'sanity-plugin-media' // 1. Εισαγωγή
import { schema } from './src/sanity/schemaTypes'
import { structure } from './src/sanity/structure'

export default defineConfig({
  name: 'default',
  title: 'B2B-IMAGE-SHOP',
  projectId: 'wj3g4ei8',
  dataset: 'production',
  basePath: '/studio', 
  plugins: [
    structureTool({ structure }), 
    visionTool(),
    media() // 2. Ενεργοποίηση
  ],
  schema: {
    types: schema.types,
  }
})