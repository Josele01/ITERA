'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Image from 'next/image';
import Link from 'next/link';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Label,
  BarChart,
  Bar
} from 'recharts';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const COLORS = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];

export default function EstadoDeFlota() {
  const [placas, setPlacas] = useState([]);
  const [placaSeleccionada, setPlacaSeleccionada] = useState('');
  const [tipoVehiculo, setTipoVehiculo] = useState(null);
  const [datosLlantas, setDatosLlantas] = useState([]);
  const [datosGraficos, setDatosGraficos] = useState([]);
  const [totalInvertido, setTotalInvertido] = useState(0);
  const [distribucionMarcas, setDistribucionMarcas] = useState([]);
  const [desgastePorMarca, setDesgastePorMarca] = useState([]);
  const [costoPorLlanta, setCostoPorLlanta] = useState([]);

  useEffect(() => {
    const obtenerPlacas = async () => {
      const { data, error } = await supabase
        .from('vista_desgaste_costos')
        .select('placa');

      if (error) {
        console.error('Error al obtener placas:', error.message);
        return;
      }

      const placasUnicas = [...new Set(data.map((item) => item.placa))].filter(Boolean);
      setPlacas(placasUnicas);
    };

    obtenerPlacas();
  }, []);

  useEffect(() => {
    const obtenerDatosVehiculo = async () => {
      if (!placaSeleccionada) return;

      const { data, error } = await supabase
        .from('vista_desgaste_costos')
        .select('codigo, tipo_vehiculo, estado_llanta, numero_medida, profundidad_mas_baja, profundidad_banda, disenio, precio_cop, marca_llanta, placa')
        .eq('placa', placaSeleccionada);

      if (error) {
        console.error('Error al obtener datos:', error.message);
        return;
      }

      if (data && data.length > 0) {
        setTipoVehiculo(data[0].tipo_vehiculo);

        const ultimasMedidasPorLlanta = Object.values(
          data.reduce((acc, item) => {
            const key = item.codigo;
            if (!acc[key] || item.numero_medida > acc[key].numero_medida) {
              acc[key] = item;
            }
            return acc;
          }, {})
        );

        setDatosLlantas(ultimasMedidasPorLlanta);

        const llantasUnicas = new Map();
        ultimasMedidasPorLlanta.forEach(({ codigo, precio_cop }) => {
          if (!llantasUnicas.has(codigo)) {
            llantasUnicas.set(codigo, precio_cop);
          }
        });
        const total = Array.from(llantasUnicas.values()).reduce((sum, val) => sum + (val || 0), 0);
        setTotalInvertido(total);

        const datosPorLlanta = {};
        data.forEach((item) => {
          if (!datosPorLlanta[item.codigo]) datosPorLlanta[item.codigo] = [];
          datosPorLlanta[item.codigo].push({
            numero_medida: item.numero_medida,
            medida_mas_baja: item.profundidad_mas_baja,
          });
        });

        const todasMedidas = [...new Set(data.map((i) => i.numero_medida))].sort((a, b) => a - b);
        const dataset = todasMedidas.map((medida) => {
          const punto = { numero_medida: medida };
          Object.entries(datosPorLlanta).forEach(([codigo, medidas]) => {
            const encontrado = medidas.find((m) => m.numero_medida === medida);
            if (encontrado) punto[codigo] = encontrado.medida_mas_baja;
          });
          return punto;
        });
        setDatosGraficos(dataset);

        const conteo = {};
        ultimasMedidasPorLlanta.forEach(({ marca_llanta }) => {
          if (marca_llanta) {
            conteo[marca_llanta] = (conteo[marca_llanta] || 0) + 1;
          }
        });

        const totalLlantas = ultimasMedidasPorLlanta.length;
        const distribucion = Object.entries(conteo).map(([marca, cantidad]) => ({
          name: marca,
          value: cantidad,
          porcentaje: ((cantidad / totalLlantas) * 100).toFixed(0),
        }));
        setDistribucionMarcas(distribucion);

        const desgasteMarca = Object.values(
          data.reduce((acc, item) => {
            const { marca_llanta, profundidad_banda, profundidad_mas_baja } = item;
            if (!marca_llanta || !profundidad_banda || !profundidad_mas_baja) return acc;
            if (!acc[marca_llanta]) acc[marca_llanta] = { marca: marca_llanta, total: 0, count: 0 };
            const desgaste = profundidad_banda - profundidad_mas_baja;
            acc[marca_llanta].total += desgaste;
            acc[marca_llanta].count += 1;
            return acc;
          }, {})
        ).map(({ marca, total, count }) => ({
          name: marca,
          value: (total / count).toFixed(2),
        }));
        setDesgastePorMarca(desgasteMarca);

        const costos = ultimasMedidasPorLlanta.map((item) => {
          const profundidadUtil = item.profundidad_banda - 3;
          const desgasteActual = item.profundidad_banda - item.profundidad_mas_baja;
          const costo = (desgasteActual / (profundidadUtil || 1)) * item.precio_cop; // evita div/0
          return {
            name: item.codigo,
            perdido: parseFloat(costo.toFixed(0)),
            restante: parseFloat((item.precio_cop - costo).toFixed(0)),
          };
        });
        setCostoPorLlanta(costos);
      }
    };

    obtenerDatosVehiculo();
  }, [placaSeleccionada]);

  const contarReemplazo = () =>
    datosLlantas.filter(
      (llanta) =>
        llanta.estado_llanta === 'Cambio urgente' ||
        llanta.estado_llanta === 'Revisar cambio'
    ).length;

  const contarAptas = () =>
    datosLlantas.filter((llanta) => llanta.estado_llanta === 'Apta').length;

  const contarRotacion = () =>
    datosLlantas.filter((llanta) => llanta.estado_llanta === 'llegando al limite').length;

  return (
    <div className="bg-white rounded-xl shadow-md p-6 text-gray-800 min-h-screen space-y-10">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Estado de la flota</h1>
        <div className="text-sm space-x-4">
          <Link href="/dashboard" className="text-gray-600 hover:underline">
            Dashboard
          </Link>
          <Link href="/analisis-de-datos" className="text-gray-600 hover:underline">
            Estadísticas
          </Link>
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Selecciona una placa:
        </label>
        <select
          value={placaSeleccionada}
          onChange={(e) => setPlacaSeleccionada(e.target.value)}
          className="border border-gray-300 rounded px-4 py-2 text-white bg-black"
        >
          <option value="">-- Seleccionar --</option>
          {placas.map((placa) => (
            <option key={placa} value={placa}>
              {placa}
            </option>
          ))}
        </select>
      </div>

      {/* --- Aquí se añadió el contenedor con los botones ACCIONES y ALERTAS --- */}
      {placaSeleccionada && (
        <div className="border rounded-xl p-4 bg-white shadow flex items-center justify-between">
          <div className="text-lg font-semibold">
            Total invertido: ${totalInvertido.toLocaleString('es-CO')} COP
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={`/estado-de-flota/acciones?placa=${encodeURIComponent(placaSeleccionada)}`}
              className={`px-4 py-2 rounded-md text-sm font-medium bg-blue-600 text-white hover:bg-blue-700`}
            >
              ACCIONES
            </Link>

            <Link
              href={`/estado-de-flota/alertas?placa=${encodeURIComponent(placaSeleccionada)}`}
              className={`px-4 py-2 rounded-md text-sm font-medium bg-red-600 text-white hover:bg-red-700`}
            >
              ALERTAS
            </Link>
          </div>
        </div>
      )}

      {placaSeleccionada && tipoVehiculo && (
        <div className="border rounded-xl p-6 bg-gray-50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="flex justify-center">
              <Image
                src={`/vehiculos/${tipoVehiculo}.png`}
                alt={`Vehículo tipo ${tipoVehiculo}`}
                width={450}
                height={300}
                className="rounded border"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Indicador color="bg-red-500" valor={contarReemplazo()} texto="Llantas para reemplazo" />
              <Indicador color="bg-blue-500" valor={contarAptas()} texto="Llantas buenas" />
              <Indicador color="bg-yellow-400" valor={contarRotacion()} texto="Llantas para rotación" />
              <div className="border rounded-lg p-4 bg-white flex flex-col justify-between">
                <h2 className="font-semibold text-lg mb-2">Condición de las llantas</h2>
                <Link
                  href={`/analisis-de-datos?placa=${placaSeleccionada}`}
                  className="underline text-blue-600 hover:text-blue-800 text-sm"
                >
                  Ver estadísticas
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {datosGraficos.length > 0 && distribucionMarcas.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="border rounded-xl p-6 bg-white">
            <h2 className="text-xl font-semibold mb-4">Desgaste promedio de banda de rodadura</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={datosGraficos}>
                <XAxis dataKey="numero_medida" />
                <YAxis domain={[0, 20]} />
                <Tooltip />
                <Legend />
                {[
                  ...new Set(
                    datosGraficos
                      .flatMap((punto) => Object.keys(punto))
                      .filter((key) => key !== 'numero_medida')
                  ),
                ].map((codigo, index) => (
                  <Line
                    key={codigo}
                    type="monotone"
                    dataKey={codigo}
                    stroke={`hsl(${(index * 60) % 360}, 70%, 50%)`}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="border rounded-xl p-6 bg-white">
            <h2 className="text-xl font-semibold mb-4">Distribución por marcas</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={distribucionMarcas}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={({ name, porcentaje }) => `${porcentaje}%`}
                  dataKey="value"
                >
                  {distribucionMarcas.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center mt-4 gap-4">
              {distribucionMarcas.map((entry, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <span
                    className="inline-block w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  ></span>
                  <span className="text-sm text-gray-700">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {costoPorLlanta.length > 0 && (
        <div className="border rounded-xl p-6 bg-white">
          <h2 className="text-xl font-semibold mb-4">Costo perdido vs restante por llanta</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={costoPorLlanta}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="perdido" fill="#f87171" stackId="a" name="Perdido" />
              <Bar dataKey="restante" fill="#34d399" stackId="a" name="Restante" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {desgastePorMarca.length > 0 && (
        <div className="border rounded-xl p-6 bg-white">
          <h2 className="text-xl font-semibold mb-4">Desgaste promedio por marca</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={desgastePorMarca}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#60a5fa" name="Desgaste promedio (mm)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function Indicador({ color, valor, texto }) {
  return (
    <div className="border rounded-lg p-4 bg-white flex items-center space-x-4">
      <div
        className={`w-12 h-12 ${color} text-white rounded-full flex items-center justify-center text-lg font-bold`}
      >
        {valor}
      </div>
      <p className="text-sm">{texto}</p>
    </div>
  );
}

















