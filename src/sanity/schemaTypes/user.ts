// src/sanity/schemaTypes/user.ts

export const user = {
  name: 'user',
  title: 'B2B Customers',
  type: 'document',
  fields: [
    { name: 'username', title: 'Username', type: 'string' },
    { name: 'fullName', title: 'Ονοματεπώνυμο', type: 'string' },
    { name: 'email', title: 'Email', type: 'string' },
    { name: 'password', title: 'Password (Hashed)', type: 'string', hidden: true },
    { name: 'companyName', title: 'Επωνυμία Εταιρείας', type: 'string' },
    { name: 'phone', title: 'Τηλέφωνο', type: 'string' },
    { name: 'afm', title: 'ΑΦΜ', type: 'string' },
    { name: 'country', title: 'Χώρα', type: 'string' },
    { 
      name: 'isApproved', 
      title: 'Έγκριση Λογαριασμού (B2B)', 
      type: 'boolean', 
      initialValue: false 
    }
  ]
}