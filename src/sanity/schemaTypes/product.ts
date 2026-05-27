import { defineField, defineType } from 'sanity'
import React from 'react'
import { useFormValue, useClient } from 'sanity'

// ==========================================================================
// CUSTOM COMPONENT ΓΙΑ ΤΑ ΚΟΥΜΠΙΑ ΔΙΑΧΕΙΡΙΣΗΣ (NATIVE SPA NAVIGATION)
// ==========================================================================
const TemplateActionsComponent = () => {
  const client = useClient({ apiVersion: '2026-05-21' })
  
  // Διαβάζουμε ζωντανά όλα τα δεδομένα της τρέχουσας φόρμας
  const allFields = useFormValue([]) as any

  if (!allFields) return null

  // Λειτουργία Αντιγραφής (Duplicate)
  const handleDuplicate = async () => {
    try {
      const docType = allFields._type || 'product'
      const newId = 'drafts.' + crypto.randomUUID()
      
      await client.create({
        ...allFields,
        _type: docType,
        _id: newId,
        _createdAt: undefined,
        _updatedAt: undefined,
        _rev: undefined,
        name: allFields.name ? `${allFields.name} (Copy)` : 'New Duplicate',
        slug: undefined, 
        sku: undefined
      })
      
      // Ακαριαία αλλαγή URL χωρίς refresh χρησιμοποιώντας το History API του browser!
      const cleanNewId = newId.replace('drafts.', '')
      const newPath = `/studio/structure/product;${cleanNewId}`
      
      window.history.pushState({}, '', newPath)
      // Στέλνουμε ένα custom event για να καταλάβει το Sanity Studio ότι άλλαξε το URL
      window.dispatchEvent(new PopStateEvent('popstate'))
      
    } catch (err: any) {
      alert('Σφάλμα αντιγραφής: ' + err.message)
    }
  }

  // Λειτουργία Διαγραφής (Delete)
  const handleDelete = async () => {
    if (!allFields._id) return
    if (confirm('Είσαι απόλυτα σίγουρος ότι θέλεις να ΔΙΑΓΡΑΨΕΙΣ οριστικά αυτό το προϊόν;')) {
      try {
        const cleanId = allFields._id.replace('drafts.', '')
        
        await client.delete(`drafts.${cleanId}`)
        await client.delete(cleanId)
        
        // Ακαριαία επιστροφή στη λίστα χωρίς refresh!
        const listPath = `/studio/structure/product`
        window.history.pushState({}, '', listPath)
        window.dispatchEvent(new PopStateEvent('popstate'))
        
      } catch (err: any) {
        alert('Σφάλμα διαγραφής: ' + err.message)
      }
    }
  }

  return React.createElement(
    'div',
    { style: { display: 'flex', gap: '12px', padding: '15px', background: '#12131a', borderRadius: '6px', marginBottom: '20px', border: '1px solid #23263b' } },
    [
      React.createElement(
        'button',
        { 
          key: 'btn-duplicate', 
          type: 'button',
          onClick: handleDuplicate, 
          style: { flex: 1, padding: '10px', background: '#22c55e', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' } 
        }, 
        '⚡ Δημιουργία Αντιγράφου (Duplicate)'
      ),
      React.createElement(
        'button',
        { 
          key: 'btn-delete', 
          type: 'button',
          onClick: handleDelete, 
          style: { padding: '10px 15px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' } 
        }, 
        '🗑️ Διαγραφή'
      )
    ]
  )
}

// ==========================================================================
// ΚΥΡΙΟ SCHEMA ΠΡΟΪΟΝΤΟΣ
// ==========================================================================
export const product = defineType({
  name: 'product',
  title: 'Προϊόντα',
  type: 'document',
  fields: [
    defineField({
      name: 'templateActions',
      title: 'Ενέργειες Διαχείρισης',
      type: 'string',
      components: {
        field: TemplateActionsComponent
      }
    }),
    defineField({ 
      name: 'name', 
      title: 'Όνομα Προϊόντος', 
      type: 'string', 
      validation: (Rule) => Rule.required() 
    }),
    defineField({ 
      name: 'slug', 
      title: 'URL Slug', 
      type: 'slug', 
      options: { source: 'name', maxLength: 96 },
      validation: (Rule) => Rule.required()
    }),
    defineField({ 
      name: 'sku', 
      title: 'Γενικό SKU (Main SKU)', 
      type: 'string',
      description: 'Ο κύριος κωδικός του προϊόντος'
    }),
    defineField({
      name: 'searchKeywords',
      title: 'Λέξεις Κλειδιά Αναζήτησης',
      type: 'text',
      description: 'Βοηθήστε την αναζήτηση γράφοντας λέξεις χωρίς τόνους ή greeklish (π.χ. agios, xeiropoihto, panagia).',
      rows: 2,
    }),
    defineField({
      name: 'shortDescription',
      title: 'Σύντομη Περιγραφή',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'longDescription',
      title: 'Κύρια Περιγραφή',
      type: 'array', 
      of: [{ type: 'block' }] 
    }),
    defineField({
      name: 'categories',
      title: 'Κατηγορίες Προϊόντος',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'category' }] }],
      validation: (Rule) => Rule.required().min(1)
    }),
    defineField({
      name: 'theme',
      title: 'Θέμα (Αγιογραφία)',
      type: 'string',
      options: {
        list: [
          { title: 'Άγιοι', value: 'agioi' },
          { title: 'Παναγία', value: 'panagia' },
          { title: 'Παραστάσεις', value: 'parastaseis' },
          { title: 'Χριστός', value: 'christos' }
        ],
        layout: 'dropdown'
      }
    }),
    defineField({ 
      name: 'price', 
      title: 'Βασική Τιμή (€)', 
      type: 'number' 
    }),
    defineField({ 
      name: 'weight', 
      title: 'Βάρος (gr)', 
      type: 'number'
    }),
    defineField({ 
      name: 'dimensions', 
      title: 'Διαστάσεις (cm)', 
      type: 'string',
      placeholder: 'π.χ. 20 x 15 cm'
    }),
    defineField({ 
      name: 'mainImage', 
      title: 'Κύρια Φωτογραφία', 
      type: 'image',
      options: { hotspot: true },
      validation: (Rule) => Rule.required()
    }),
    defineField({
      name: 'gallery',
      title: 'Gallery Φωτογραφιών',
      type: 'array',
      of: [
        {
          type: 'image',
          options: { hotspot: true }
        }
      ]
    }),
    defineField({
      name: 'variants',
      title: 'Παραλλαγές',
      type: 'array',
      of: [{ type: 'productVariant' }] 
    })
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'sku',
      media: 'mainImage'
    }
  }
})