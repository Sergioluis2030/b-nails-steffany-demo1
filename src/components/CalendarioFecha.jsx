import { useState, useEffect, useRef } from "react";

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const MESES_CORTOS = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

const DIAS_SEMANA = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

const pad2 = (n) => String(n).padStart(2, "0");

function formatFechaLegible(fechaStr) {
  if (!fechaStr || !/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) return "Selecciona una fecha…";
  const [y, m, d] = fechaStr.split("-").map(Number);
  return `${d} ${MESES_CORTOS[m - 1]} ${y}`;
}

function sumarMes(mesStr, delta) {
  const [y, m] = mesStr.split("-").map(Number);
  const fecha = new Date(y, m - 1 + delta, 1);
  return `${fecha.getFullYear()}-${pad2(fecha.getMonth() + 1)}`;
}

export default function CalendarioFecha({
  value,
  min,
  mesVisible,
  onMesChange,
  onChange,
  bloqueosMes = [],
}) {
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    const handleOutside = (e) => {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target)) {
        setAbierto(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [abierto]);

  const bloqueosPorFecha = new Map();
  for (const b of bloqueosMes) {
    const f = String(b?.fecha || "").slice(0, 10);
    if (!f) continue;
    const prev = bloqueosPorFecha.get(f) || { completo: false, motivo: "", parciales: 0 };
    if (b.dia_completo) {
      bloqueosPorFecha.set(f, {
        completo: true,
        motivo: b.motivo || prev.motivo,
        parciales: prev.parciales,
      });
    } else {
      bloqueosPorFecha.set(f, {
        completo: prev.completo,
        motivo: prev.motivo || b.motivo || "",
        parciales: prev.parciales + 1,
      });
    }
  }

  const [anio, mes] = mesVisible.split("-").map(Number);
  const diasEnMes = new Date(anio, mes, 0).getDate();
  const primerDiaSemana = (new Date(anio, mes - 1, 1).getDay() + 6) % 7;
  const mesMin = (min || "").slice(0, 7);
  const puedeRetroceder = !mesMin || mesVisible > mesMin;

  const celdas = [];
  for (let i = 0; i < primerDiaSemana; i++) celdas.push(null);
  for (let d = 1; d <= diasEnMes; d++) {
    celdas.push(`${anio}-${pad2(mes)}-${pad2(d)}`);
  }

  const infoSeleccionada = value ? bloqueosPorFecha.get(value) : null;
  const seleccionadaBloqueada = Boolean(infoSeleccionada?.completo);

  const abrirCalendario = () => {
    if (!abierto && value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const mesValor = value.slice(0, 7);
      if (mesValor !== mesVisible) onMesChange(mesValor);
    }
    setAbierto((v) => !v);
  };

  return (
    <div ref={contenedorRef} className="relative mt-1.5">
      <button
        type="button"
        onClick={abrirCalendario}
        aria-expanded={abierto}
        aria-haspopup="dialog"
        className={`w-full px-4 py-3 rounded-xl border bg-white text-left text-[14px] flex items-center justify-between gap-2 transition outline-none focus:ring-2 focus:ring-gold-300/40 ${
          seleccionadaBloqueada
            ? "border-rose-300 text-rose-700"
            : "border-cocoa-200 text-cocoa-800 focus:border-cocoa-400"
        }`}
      >
        <span className={value ? "font-medium" : "text-cocoa-300"}>
          {formatFechaLegible(value)}
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {seleccionadaBloqueada && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
              Bloqueado
            </span>
          )}
          <span className="text-[15px]" aria-hidden="true">📅</span>
        </span>
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label="Seleccionar fecha"
          className="absolute left-0 top-full mt-2 z-30 w-full min-w-[280px] sm:w-[320px] bg-white rounded-2xl shadow-xl border border-cocoa-100 p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              disabled={!puedeRetroceder}
              onClick={() => puedeRetroceder && onMesChange(sumarMes(mesVisible, -1))}
              aria-label="Mes anterior"
              className={`w-8 h-8 rounded-lg flex items-center justify-center text-[14px] border transition ${
                puedeRetroceder
                  ? "border-cocoa-200 text-cocoa-700 hover:bg-cream-100"
                  : "border-cocoa-100 text-cocoa-300 cursor-not-allowed"
              }`}
            >
              ‹
            </button>
            <p className="text-[13.5px] font-bold text-cocoa-800">
              {MESES[mes - 1]} {anio}
            </p>
            <button
              type="button"
              onClick={() => onMesChange(sumarMes(mesVisible, 1))}
              aria-label="Mes siguiente"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[14px] border border-cocoa-200 text-cocoa-700 hover:bg-cream-100 transition"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
            {DIAS_SEMANA.map((d) => (
              <span key={d} className="text-[11px] font-semibold text-cocoa-400 py-1">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {celdas.map((fechaStr, idx) => {
              if (!fechaStr) return <div key={`empty-${idx}`} />;
              const diaNum = Number(fechaStr.slice(8, 10));
              const esPasado = Boolean(min && fechaStr < min);
              const info = bloqueosPorFecha.get(fechaStr);
              const diaBloqueado = Boolean(info?.completo);
              const tieneParcial = Boolean(!diaBloqueado && info?.parciales);
              const deshabilitado = esPasado || diaBloqueado;
              const seleccionado = fechaStr === value;
              const esHoy = fechaStr === min;

              let clase = "text-cocoa-700 hover:bg-cream-100 font-medium";
              if (esPasado) {
                clase = "text-cocoa-300 cursor-not-allowed";
              } else if (diaBloqueado) {
                clase = "bg-rose-50 text-rose-300 border border-rose-100 line-through cursor-not-allowed";
              } else if (seleccionado) {
                clase = "bg-gold-450 text-white font-bold shadow-sm";
              } else if (esHoy) {
                clase = "border border-gold-300 text-cocoa-800 font-semibold hover:bg-cream-100";
              }

              const tooltip = diaBloqueado
                ? (info?.motivo ? `No disponible: ${info.motivo}` : "Día bloqueado")
                : tieneParcial
                  ? "Algunos horarios bloqueados"
                  : undefined;

              return (
                <button
                  key={fechaStr}
                  type="button"
                  disabled={deshabilitado}
                  title={tooltip}
                  onClick={() => {
                    onChange(fechaStr);
                    setAbierto(false);
                  }}
                  className={`relative h-9 rounded-lg text-[12.5px] flex items-center justify-center transition ${clase}`}
                >
                  <span>{diaNum}</span>
                  {tieneParcial && !seleccionado && !esPasado && (
                    <span
                      className="absolute bottom-1 w-1 h-1 rounded-full bg-caramel-500"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-3 pt-2.5 border-t border-cocoa-100 flex items-center justify-between text-[11px] text-cocoa-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded bg-rose-100 border border-rose-200 inline-block" />
              Día bloqueado
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-caramel-500 inline-block" />
              Horarios limitados
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
