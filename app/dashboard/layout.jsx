// app/dashboard/layout.jsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'

export default function DashboardLayout({ children }) {
  const pathname = usePathname()

  const menuItems = [
    { label: 'Inicio', href: '/dashboard' },
    { label: 'Estado de la flota', href: '/estado-de-flota' },
    { label: 'Descargas', href: '/dashboard/descargas' },
    { label: 'Ingreso de Datos', href: '/ingreso/datos' },
    { label: 'Estadísticas', href: '/analisis-de-datos' },
  ]

  return (
    <div className="flex min-h-screen">
      {/* Barra lateral izquierda */}
      <aside className="w-64 bg-blue-800 text-white p-6 space-y-4">
        {/* Logo en la parte superior */}
        <div className="flex justify-center mb-4">
          <Image
            src="/logo.jpg"
            alt="Logo de la empresa"
            width={120}
            height={60}
            priority
          />
        </div>

        <h2 className="text-2xl font-bold mb-6 text-center">Mi Dashboard</h2>

        {/* Menú de navegación */}
        <nav className="space-y-2">
          {menuItems.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className={`block px-4 py-2 rounded hover:bg-blue-700 transition ${
                pathname === href ? 'bg-blue-700' : ''
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Contenido principal del dashboard */}
      <main className="flex-1 p-6 bg-gray-50">{children}</main>
    </div>
  )
}

