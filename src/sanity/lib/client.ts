import { createClient } from 'next-sanity'

const projectId = 'wj3g4ei8'
const dataset = 'production'
const apiVersion = '2026-05-21'

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  // Χρησιμοποιεί το token ΜΟΝΟ στον server του Next.js. 
  // Μέσα στο Studio (browser) το αφήνει κενό για να παίρνει τα Admin δικαιώματά σου!
  token: typeof window === 'undefined' ? process.env.SANITY_API_WRITE_TOKEN : undefined,
})