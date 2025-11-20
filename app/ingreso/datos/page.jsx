'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function DatosGeneralesPage() {
  const router = useRouter()
  const [generalData, setGeneralData] = useState({
    placa: '',
    numero_medida: '',
    fecha: '',
    kilometraje: '',
    tipo_vehiculo: '',
    marca_vehiculo: '',
    tiempo: '',
  })

  const handleChange = (e) => {
    setGeneralData({ ...generalData, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    localStorage.setItem('generalData', JSON.stringify(generalData))
    router.push('/ingreso/llantas')
  }

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Datos Generales del Vehículo</h1>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
        <input type="text" name="placa" value={generalData.placa} onChange={handleChange} placeholder="Placa" required />
        <input type="text" name="numero_medida" value={generalData.numero_medida} onChange={handleChange} placeholder="Número de medida" required />
        <input type="date" name="fecha" value={generalData.fecha} onChange={handleChange} required />
        <input type="number" name="kilometraje" value={generalData.kilometraje} onChange={handleChange} placeholder="Kilometraje" required />
        <input type="text" name="tipo_vehiculo" value={generalData.tipo_vehiculo} onChange={handleChange} placeholder="Tipo de vehículo" required />
        <input type="text" name="marca_vehiculo" value={generalData.marca_vehiculo} onChange={handleChange} placeholder="Marca del vehículo" required />
        <input type="number" name="tiempo" value={generalData.tiempo} onChange={handleChange} placeholder="Tiempo (min)" required />

        <button type="submit" className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700">
          Siguiente: Ingresar Llantas
        </button>
      </form>
    </div>
  )
}







