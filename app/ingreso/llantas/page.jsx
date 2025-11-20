'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

export default function IngresoLlantasPage() {
  const router = useRouter()
  const supabase = createClientComponentClient()  // ✅ Cliente autenticado
  const [llantas, setLlantas] = useState([])
  const [cantidad, setCantidad] = useState('')
  const [generalData, setGeneralData] = useState(null)

  useEffect(() => {
    const data = localStorage.getItem('generalData')
    if (data) setGeneralData(JSON.parse(data))
  }, [])

  const handleCantidad = () => {
    const num = parseInt(cantidad)
    if (!isNaN(num) && num > 0) {
      const filas = Array.from({ length: num }, () => ({
        posicion: '', marca_llanta: '', codigo: '', n_r: '', dimension: '', disenio: '',
        ext: '', cent_1: '', cent_2: '', int: '', presion: ''
      }))
      setLlantas(filas)
    }
  }

  const handleChange = (index, field, value) => {
    const nuevasLlantas = [...llantas]
    nuevasLlantas[index][field] = value
    setLlantas(nuevasLlantas)
  }

  const handleGuardar = async () => {
    if (!generalData) return alert('Faltan datos generales')

    const datosCompletos = llantas.map((llanta) => {
      const llantaSanitizada = {}
      for (const key in llanta) {
        llantaSanitizada[key] = llanta[key] === '' ? null : llanta[key]
      }
      return {
        ...generalData,
        ...llantaSanitizada
      }
    })

    const { error } = await supabase.from('BD').insert(datosCompletos)
    if (error) {
      alert('❌ Error al guardar: ' + error.message)
    } else {
      alert('✅ ¡Datos guardados con éxito!')
      setCantidad('')
      setLlantas([])
      localStorage.removeItem('generalData')
      router.push('/ingreso/datos')
    }
  }

  return (
    <div className="p-6 max-w-full mx-auto">
      <h1 className="text-2xl font-bold mb-4">Ingreso de Medidas por Llanta</h1>

      <div className="flex items-center gap-2 mb-4">
        <input
          type="number"
          placeholder="Cantidad de llantas"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          className="border p-2 rounded w-48"
        />
        <button
          onClick={handleCantidad}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Generar Tabla
        </button>
        <button
          onClick={() => router.push('/ingreso/datos')}
          className="ml-auto text-blue-600 underline"
        >
          ← Regresar a Datos Generales
        </button>
      </div>

      {llantas.length > 0 && (
        <div className="overflow-x-auto">
          <table className="table-auto w-full border-collapse">
            <thead>
              <tr className="bg-blue-700 text-white">
                <th className="border p-2">Posición</th>
                <th className="border p-2">Marca de llanta</th>
                <th className="border p-2">Código</th>
                <th className="border p-2">N/R</th>
                <th className="border p-2">Dimensión</th>
                <th className="border p-2">Diseño</th>
                <th className="border p-2">Ext</th>
                <th className="border p-2">Cent1</th>
                <th className="border p-2">Cent2</th>
                <th className="border p-2">Int</th>
                <th className="border p-2">Presión</th>
              </tr>
            </thead>
            <tbody>
              {llantas.map((llanta, index) => (
                <tr key={index} className="bg-white">
                  {Object.entries(llanta).map(([key, value]) => (
                    <td key={key} className="border p-2">
                      <input
                        type="text"
                        value={value}
                        onChange={(e) => handleChange(index, key, e.target.value)}
                        className="w-full border rounded p-1"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4">
            <button
              onClick={handleGuardar}
              className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
            >
              Guardar Datos en Supabase
            </button>
          </div>
        </div>
      )}
    </div>
  )
}




