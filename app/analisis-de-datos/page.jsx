 'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function AnalisisDeDatos() {
  const [datos, setDatos] = useState([]);
  const [placas, setPlacas] = useState([]);
  const [placaSeleccionada, setPlacaSeleccionada] = useState('');

  useEffect(() => {
    const obtenerPlacas = async () => {
      const { data, error } = await supabase
        .from('vista_desgaste_costos')
        .select('placa');

      if (error) {
        console.error('Error al obtener placas:', error.message);
        return;
      }

      const placasUnicas = [...new Set(data.map((item) => item.placa))];
      setPlacas(placasUnicas);
    };

    obtenerPlacas();
  }, []);

  useEffect(() => {
    const obtenerDatos = async () => {
      if (!placaSeleccionada) return;

      const { data, error } = await supabase
        .from('vista_desgaste_costos')
        .select('*')
        .eq('placa', placaSeleccionada);

      if (error) {
        console.error('Error al obtener datos:', error.message);
        return;
      }

      const datosProcesados = calcularIndicadores(data);
      setDatos(datosProcesados);
    };

    obtenerDatos();
  }, [placaSeleccionada]);

  const calcularIndicadores = (datos) => {
    const agrupados = {};

    datos.forEach((fila) => {
      const idLlanta = fila.placa + '-' + fila.codigo;
      if (!agrupados[idLlanta]) agrupados[idLlanta] = [];
      agrupados[idLlanta].push(fila);
    });

    const resultados = [];

    Object.values(agrupados).forEach((mediciones) => {
      const ordenadas = mediciones.sort(
        (a, b) => a.numero_medida - b.numero_medida
      );

      const ultima = ordenadas[ordenadas.length - 1];
      const penultima = ordenadas.length > 1 ? ordenadas[ordenadas.length - 2] : null;

      const prof_c2 = parseFloat(ultima.profundidad_mas_baja);
      const prof_i = parseFloat(ultima.profundidad_banda);
      const km2 = parseFloat(ultima.kilometraje);
      const prof_l = 3;

      const prof_c1 = penultima ? parseFloat(penultima.profundidad_mas_baja) : null;
      const km1 = penultima ? parseFloat(penultima.kilometraje) : null;

      const marca = ultima.marca_llanta || '';

      let porcentaje_desgaste = '--';
      if (!isNaN(prof_i) && !isNaN(prof_c2) && prof_i !== prof_l) {
        porcentaje_desgaste = (((prof_i - prof_c2) / (prof_i - prof_l)) * 100).toFixed(2) + '%';
      }

      let desgaste_km_valor = null;
      let desgaste_km = '--';
      if (
        penultima &&
        !isNaN(prof_c1) &&
        !isNaN(prof_c2) &&
        !isNaN(km1) &&
        !isNaN(km2) &&
        km2 !== km1
      ) {
        desgaste_km_valor = (prof_c1 - prof_c2) / (km2 - km1);
        desgaste_km = desgaste_km_valor.toExponential(4);
      }

      let prof_res_valor = null;
      let prof_res = '--';
      if (!isNaN(prof_c2)) {
        prof_res_valor = prof_c2 - prof_l;
        prof_res = prof_res_valor.toFixed(2);
      }

      let km_res = '--';
      if (
        desgaste_km_valor !== null &&
        desgaste_km_valor !== 0 &&
        prof_res_valor !== null
      ) {
        km_res = Math.round(prof_res_valor / desgaste_km_valor);
      }

      let km_lim = '--';
      if (!isNaN(km2) && !isNaN(km_res)) {
        km_lim = Math.round(km2 + km_res);
      }

      resultados.push({
        ...ultima,
        marca,
        porcentaje_desgaste,
        desgaste_km,
        prof_res,
        km_res,
        km_lim,
      });
    });

    return resultados.sort((a, b) => {
      if (a.placa !== b.placa) return a.placa.localeCompare(b.placa);
      return a.posicion - b.posicion;
    });
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-4 text-gray-800">
      <h1 className="text-2xl font-bold mb-4">Análisis de Desgaste y Costos</h1>

      {/* Selector de placa */}
      <div className="mb-6">
        <label htmlFor="placa" className="block mb-1 font-semibold text-gray-700">
          Selecciona una placa:
        </label>
        <select
          id="placa"
          value={placaSeleccionada}
          onChange={(e) => setPlacaSeleccionada(e.target.value)}
          className="bg-gray-800 text-white p-2 rounded-md"
        >
          <option value="">-- Selecciona una placa --</option>
          {placas.map((placa, index) => (
            <option key={index} value={placa}>
              {placa}
            </option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto">
        <table className="table-auto w-full text-sm text-left border border-gray-300 text-gray-800">
          <thead className="bg-gray-200">
            <tr>
              <th className="p-2">Fecha</th>
              <th className="p-2">Placa</th>
              <th className="p-2">Posición</th>
              <th className="p-2">Marca</th>
              <th className="p-2">Diseño</th>
              <th className="p-2">Prof. más baja</th>
              <th className="p-2">% Desgaste</th>
              <th className="p-2">Desgaste por km</th>
              <th className="p-2">Prof. restante</th>
              <th className="p-2">Km restantes</th>
              <th className="p-2">Km límite</th>
            </tr>
          </thead>
          <tbody>
            {datos.map((fila, index) => (
              <tr key={index} className="border-t border-gray-300">
                <td className="p-2">{fila.fecha}</td>
                <td className="p-2">{fila.placa}</td>
                <td className="p-2">{fila.posicion}</td>
                <td className="p-2">{fila.marca}</td>
                <td className="p-2">{fila.disenio}</td>
                <td className="p-2">{fila.profundidad_mas_baja} mm</td>
                <td className="p-2">{fila.porcentaje_desgaste}</td>
                <td className="p-2">{fila.desgaste_km}</td>
                <td className="p-2">{fila.prof_res}</td>
                <td className="p-2">{fila.km_res}</td>
                <td className="p-2">{fila.km_lim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}










