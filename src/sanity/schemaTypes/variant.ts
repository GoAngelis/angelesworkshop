import { defineType, defineField } from 'sanity'

export const variant = defineType({
  name: 'productVariant', // Το ονομάζουμε productVariant για να είναι μοναδικό
  title: 'Παραλλαγή Προϊόντος',
  type: 'object',
  fields: [
    defineField({ name: 'variantTitle', title: 'Τίτλος Παραλλαγής', type: 'string' }),
    defineField({ name: 'variantSku', title: 'SKU Παραλλαγής', type: 'string' }),
    defineField({ name: 'variantPrice', title: 'Τιμή Παραλλαγής (€)', type: 'number' }),
    defineField({ name: 'variantWeight', title: 'Βάρος (gr)', type: 'number' }),
    defineField({ name: 'variantDimensions', title: 'Διαστάσεις (cm)', type: 'string' }),
    defineField({ name: 'variantImage', title: 'Φωτογραφία Παραλλαγής', type: 'image' })
  ],
  preview: {
    select: {
      title: 'variantTitle',
      subtitle: 'variantSku',
      media: 'variantImage'
    }
  }
})