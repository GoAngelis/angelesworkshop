import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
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
    visionTool()
  ],
  schema: {
    types: schema.types,
  }
})