"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useSearchParams } from "next/navigation"

export default function AccionesPage() {
  const searchParams = useSearchParams()
  const placa = searchParams.get("placa") // viene desde /estado-de-flota
  const [llantas, setLlantas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!placa) return

    const fetchData = async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from("BD")
        .select("*")
        .eq("placa", placa)

      if (error) {
        console.error("Error al cargar llantas:", error)
      } else {
        setLlantas(data)
      }
      setLoading(false)
    }

    fetchData()
  }, [placa])

  if (loading) return <p className="p-4 text-gray-700">Cargando datos...</p>
  if (!placa) return <p className="p-4 text-gray-700">No se ha seleccionado ninguna placa.</p>

  // --- Función para determinar el estado de cada llanta ---
  const calcularEstadoLlantas = () => {
    return llantas.map((llanta) => {
      const profInt = parseFloat(llanta.prof_int)
      const profExt = parseFloat(llanta.prof_ext)
      const profMay = Math.max(profInt, profExt)
      const difIntExt = Math.abs(profExt - profInt)
      const porcentaje = (difIntExt / profMay) * 100

      let destino
      if (isNaN(profInt) || isNaN(profExt)) {
        destino = "Datos incompletos"
      } else if (porcentaje <= 7) {
        destino = "Apta"
      } else {
        destino = "Rotación"
      }

      return {
        codigo: llanta.codigo,
        posicionActual: llanta.posicion || "N/A",
        posicionDestino: destino,
      }
    })
  }

  const resultados = calcularEstadoLlantas()

  return (
    <main className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Acciones recomendadas para la placa {placa}
      </h1>

      {/* --- Recuadro de Rotación --- */}
      <section className="bg-white p-6 rounded-2xl shadow mb-8">
        <h2 className="text-xl font-semibold text-blue-700 mb-4">🌀 Rotación</h2>
        <p className="text-gray-700 mb-4">
          A continuación se muestran las llantas del vehículo con su análisis de rotación según las profundidades interna y externa.
        </p>

        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300 rounded-lg">
            <thead className="bg-blue-100">
              <tr>
                <th className="px-4 py-2 border text-left">Código de llanta</th>
                <th className="px-4 py-2 border text-left">Posición actual</th>
                <th className="px-4 py-2 border text-left">Posición destino</th>
              </tr>
            </thead>
            <tbody>
              {resultados.map((item) => (
                <tr key={item.codigo} className="hover:bg-gray-50">
                  <td className="px-4 py-2 border">{item.codigo}</td>
                  <td className="px-4 py-2 border">{item.posicionActual}</td>
                  <td
                    className={`px-4 py-2 border font-semibold ${
                      item.posicionDestino === "Rotación"
                        ? "text-yellow-600"
                        : item.posicionDestino === "Apta"
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {item.posicionDestino}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* --- Recuadro de Cambio --- */}
      <section className="bg-white p-6 rounded-2xl shadow mb-8">
        <h2 className="text-xl font-semibold text-green-700 mb-4">🔁 Cambio</h2>
        <p className="text-gray-700">Aquí se mostrarán las recomendaciones para cambio de llantas (pendiente de desarrollo).</p>
      </section>

      {/* --- Recuadro de Alineación --- */}
      <section className="bg-white p-6 rounded-2xl shadow mb-8">
        <h2 className="text-xl font-semibold text-purple-700 mb-4">⚙️ Alineación</h2>
        <p className="text-gray-700">Aquí se mostrarán alertas o recordatorios de alineación (pendiente de desarrollo).</p>
      </section>

      {/* --- Recuadro de Revisión de presión --- */}
      <section className="bg-white p-6 rounded-2xl shadow">
        <h2 className="text-xl font-semibold text-red-700 mb-4">💨 Revisión de presión</h2>
        <p className="text-gray-700">Aquí se mostrarán recordatorios o registros de presión de llantas (pendiente de desarrollo).</p>
      </section>
    </main>
  )
}
