'use client'

import dynamic from 'next/dynamic'
import config from '../../../../sanity.config' 

// Φορτώνουμε το NextStudio δυναμικά, ΜΟΝΟ στον browser (ssr: false)
const DynamicNextStudio = dynamic(
  () => import('next-sanity/studio').then((mod) => mod.NextStudio),
  { ssr: false }
)

export default function Page() {
  return (
    <div style={{ 
      position: 'fixed', 
      top: 0, 
      left: 0, 
      width: '100vw', 
      height: '100vh', 
      zIndex: 99999,
      backgroundColor: '#fff' // Δίνει ένα λευκό background μέχρι να φορτώσει
    }}>
      <DynamicNextStudio config={config} />
    </div>
  )
}