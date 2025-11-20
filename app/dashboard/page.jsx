"use client"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

export default function DashboardPage() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()
      const { data, error } = await supabase.from("BD").select("*")
      if (error) {
        console.error(error)
      } else {
        setData(data)
      }
      setLoading(false)
    }

    fetchData()
  }, [])

  if (loading) return <p>Cargando...</p>

  // KPIs
  const totalVehiculos = new Set(data.map(item => item.placa)).size

  // Llantas únicas por código
  const codigosUnicos = new Set(data.map(item => item.codigo))
  const totalLlantasUnicas = codigosUnicos.size

  // Llantas nuevas: contar códigos únicos que tengan al menos un registro con n_r === 'N'
  const codigosNuevos = new Set(
    data.filter(item => item.n_r === 'N').map(item => item.codigo)
  )
  const totalLlantasNuevas = codigosNuevos.size

  // Última medición y conteo por placa
  const ultimaMedicionPorVehiculo = {}
  const conteoMedicionesPorVehiculo = {}

  data.forEach(item => {
    const { placa, fecha } = item

    // Última fecha por placa
    if (!ultimaMedicionPorVehiculo[placa] || new Date(fecha) > new Date(ultimaMedicionPorVehiculo[placa])) {
      ultimaMedicionPorVehiculo[placa] = fecha
    }

    // Conteo de mediciones por placa
    if (!conteoMedicionesPorVehiculo[placa]) {
      conteoMedicionesPorVehiculo[placa] = new Set()
    }
    conteoMedicionesPorVehiculo[placa].add(fecha + item.numero_medida)
  })

  return (
    <main className="p-4">
      <h1 className="text-gray-900 font-bold text-xl mb-4">Dashboard de KPIs</h1>

      {/* KPIs principales */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <div className="bg-blue-600 text-white p-4 rounded shadow">
          <h2 className="text-lg font-semibold">Total Vehículos</h2>
          <p className="text-2xl">{totalVehiculos}</p>
        </div>
        <div className="bg-green-600 text-white p-4 rounded shadow">
          <h2 className="text-lg font-semibold">Total de llantas registradas</h2>
          <p className="text-2xl">{totalLlantasUnicas}</p>
        </div>
        <div className="bg-yellow-400 text-white p-4 rounded shadow">
          <h2 className="text-lg font-semibold">Llantas nuevas en uso</h2>
          <p className="text-2xl">{totalLlantasNuevas}</p>
        </div>
      </div>

      {/* Última medición y mediciones por vehículo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Última medición */}
        <div className="bg-gray-100 border border-gray-400 p-4 rounded shadow-lg">
          <h2 className="text-gray-900 font-bold text-md mb-2">Última medición por vehículo</h2>
          <ul className="list-disc list-inside text-gray-900">
            {Object.entries(ultimaMedicionPorVehiculo).map(([placa, fecha]) => (
              <li key={placa}>{placa}: {fecha}</li>
            ))}
          </ul>
        </div>

        {/* Número de mediciones */}
        <div className="bg-gray-100 border border-gray-400 p-4 rounded shadow-lg">
          <h2 className="text-gray-900 font-bold text-md mb-2">Número de mediciones por vehículo</h2>
          <ul className="list-disc list-inside text-gray-900">
            {Object.entries(conteoMedicionesPorVehiculo).map(([placa, fechasSet]) => (
              <li key={placa}>{placa}: {fechasSet.size}</li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  )
}





