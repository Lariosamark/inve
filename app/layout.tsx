import './global.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Inventory Management System',
  description: 'Modern inventory management with barcode scanning',
  keywords: 'inventory, barcode, scanner, management, stock',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}