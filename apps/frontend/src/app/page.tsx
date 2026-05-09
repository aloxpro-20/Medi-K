"use client";

import { useEffect, useMemo, useState } from "react";

type RiskLevel = "Bajo" | "Medio" | "Alto" | "Emergencia";

type HealthRecord = {
  id: number;
  date: string;
  symptom: string;
  intensity: number;
  duration: string;
  sleep: string;
  mood: string;
  medication: string;
  notes: string;
  risk: RiskLevel;
};

const STORAGE_KEY = "medik_records";

function classifyRisk(record: Omit<HealthRecord, "id" | "date" | "risk">): RiskLevel {
  const text = `${record.symptom} ${record.notes}`.toLowerCase();

  const emergencyWords = [
    "pecho",
    "respirar",
    "desmayo",
    "sangrado",
    "confusión",
    "confusion",
    "convulsión",
    "convulsion",
    "debilidad",
    "parálisis",
    "paralisis",
    "insoportable",
  ];

  if (emergencyWords.some((word) => text.includes(word)) || record.intensity >= 9) {
    return "Emergencia";
  }

  if (record.intensity >= 7) return "Alto";
  if (record.intensity >= 4) return "Medio";
  return "Bajo";
}

function riskClass(risk: RiskLevel) {
  if (risk === "Emergencia") return "bg-red-100 text-red-800 border-red-200";
  if (risk === "Alto") return "bg-orange-100 text-orange-800 border-orange-200";
  if (risk === "Medio") return "bg-yellow-100 text-yellow-800 border-yellow-200";
  return "bg-green-100 text-green-800 border-green-200";
}

export default function HomePage() {
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [report, setReport] = useState("Aún no se ha generado un resumen.");
  const [form, setForm] = useState({
    symptom: "",
    intensity: "5",
    duration: "",
    sleep: "",
    mood: "Normal",
    medication: "",
    notes: "",
  });

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setRecords(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }, [records]);

  const average = useMemo(() => {
    if (records.length === 0) return "0";
    const value = records.reduce((sum, item) => sum + item.intensity, 0) / records.length;
    return value.toFixed(1);
  }, [records]);

  const globalRisk: RiskLevel = useMemo(() => {
    if (records.some((item) => item.risk === "Emergencia")) return "Emergencia";
    if (records.some((item) => item.risk === "Alto")) return "Alto";
    if (records.some((item) => item.risk === "Medio")) return "Medio";
    return "Bajo";
  }, [records]);

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function addRecord() {
    if (!form.symptom.trim() || !form.duration.trim()) {
      alert("Completa al menos el síntoma y la duración.");
      return;
    }

    const clean = {
      symptom: form.symptom.trim(),
      intensity: Number(form.intensity),
      duration: form.duration.trim(),
      sleep: form.sleep.trim() || "No especificado",
      mood: form.mood,
      medication: form.medication.trim() || "No especificado",
      notes: form.notes.trim() || "Sin notas adicionales",
    };

    const record: HealthRecord = {
      id: Date.now(),
      date: new Date().toLocaleString("es-MX"),
      ...clean,
      risk: classifyRisk(clean),
    };

    setRecords((current) => [record, ...current]);

    setForm({
      symptom: "",
      intensity: "5",
      duration: "",
      sleep: "",
      mood: "Normal",
      medication: "",
      notes: "",
    });
  }

  function fillExample() {
    setForm({
      symptom: "Dolor de cabeza",
      intensity: "7",
      duration: "5 horas",
      sleep: "4",
      mood: "Estresado",
      medication: "Paracetamol",
      notes: "Empezó después de trabajar y dormir poco.",
    });
  }

  function deleteRecord(id: number) {
    setRecords((current) => current.filter((item) => item.id !== id));
  }

  function clearRecords() {
    if (!confirm("¿Seguro que quieres borrar todos los registros?")) return;
    setRecords([]);
    setReport("Aún no se ha generado un resumen.");
  }

  function generateReport() {
    if (records.length === 0) {
      setReport("No hay registros suficientes para generar un resumen.");
      return;
    }

    const repeatedMap = new Map<string, number>();
    records.forEach((item) => {
      const key = item.symptom.toLowerCase();
      repeatedMap.set(key, (repeatedMap.get(key) || 0) + 1);
    });

    const repeated = Array.from(repeatedMap.entries())
      .filter(([, count]) => count > 1)
      .map(([symptom, count]) => `${symptom} (${count} veces)`);

    const highRecords = records.filter(
      (item) => item.risk === "Alto" || item.risk === "Emergencia"
    );

    const text = `RESUMEN PREVENTIVO PARA CONSULTA MÉDICA

Cantidad de registros: ${records.length}
Intensidad promedio: ${average}/10
Nivel preventivo general: ${globalRisk}

Síntomas registrados:
${records
  .map(
    (item, index) =>
      `${index + 1}. ${item.symptom} | Intensidad: ${item.intensity}/10 | Duración: ${item.duration} | Estado: ${item.mood} | Riesgo: ${item.risk}`
  )
  .join("\n")}

Síntomas repetidos:
${repeated.length ? repeated.join("\n") : "No se detectaron síntomas repetidos por nombre."}

Registros de mayor atención:
${
  highRecords.length
    ? highRecords
        .map((item) => `- ${item.symptom}: intensidad ${item.intensity}/10, riesgo ${item.risk}.`)
        .join("\n")
    : "No hay registros clasificados como alto o emergencia."
}

Preguntas sugeridas para el médico:
1. ¿Qué podría estar causando estos síntomas?
2. ¿Debo realizarme algún estudio o revisión?
3. ¿Qué señales indicarían que debo buscar atención urgente?
4. ¿Qué hábitos debería monitorear durante los próximos días?

Nota: Medi-K no diagnostica ni receta. Este resumen solo organiza información para apoyar una consulta profesional.`;

    setReport(text);
  }

  async function copyReport() {
    await navigator.clipboard.writeText(report);
    alert("Resumen copiado.");
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-blue-100 p-5 text-slate-950">
      <div className="mx-auto max-w-7xl">
        <nav className="mb-6 flex flex-col gap-4 rounded-3xl border border-blue-100 bg-white/85 p-5 shadow-xl shadow-blue-900/5 backdrop-blur md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-blue-800 to-cyan-500 text-3xl font-black text-white shadow-lg shadow-blue-800/20">
              ✚
            </div>
            <div>
              <h1 className="text-3xl font-black text-blue-950">Medi-K</h1>
              <p className="font-semibold text-slate-500">
                Asistente preventivo de salud con IA
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={generateReport}
              className="rounded-2xl bg-blue-800 px-5 py-3 font-black text-white shadow-lg shadow-blue-800/20"
            >
              Generar resumen
            </button>
            <button
              onClick={clearRecords}
              className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3 font-black text-red-700"
            >
              Limpiar
            </button>
          </div>
        </nav>

        <section className="mb-6 rounded-[2rem] border border-blue-100 bg-white/90 p-7 shadow-xl shadow-blue-900/5">
          <p className="mb-4 inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-black text-blue-800">
            Proyecto hackathon · Salud preventiva
          </p>
          <h2 className="max-w-4xl text-5xl font-black leading-tight tracking-tight text-slate-950 md:text-6xl">
            Tu memoria preventiva de salud, organizada.
          </h2>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            Medi-K permite registrar síntomas, intensidad, duración, sueño, estado de ánimo y notas.
            Después clasifica niveles preventivos y genera un resumen para consulta médica.
          </p>
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 leading-7 text-amber-900">
            <strong>Importante:</strong> Medi-K no diagnostica, no receta y no reemplaza a un médico.
            Si hay dolor en pecho, dificultad para respirar, desmayo, sangrado intenso, confusión severa o síntomas muy fuertes, busca atención médica inmediata.
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[2rem] border border-blue-100 bg-white/90 p-6 shadow-xl shadow-blue-900/5">
            <h2 className="mb-4 text-2xl font-black text-blue-950">Registrar síntoma</h2>

            <label className="mb-2 block font-black text-blue-950">Síntoma principal</label>
            <input
              value={form.symptom}
              onChange={(event) => updateField("symptom", event.target.value)}
              className="mb-4 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
              placeholder="Ej. Dolor de cabeza"
            />

            <label className="mb-2 block font-black text-blue-950">Intensidad 1-10</label>
            <input
              value={form.intensity}
              onChange={(event) => updateField("intensity", event.target.value)}
              className="mb-4 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
              type="number"
              min="1"
              max="10"
            />

            <label className="mb-2 block font-black text-blue-950">Duración</label>
            <input
              value={form.duration}
              onChange={(event) => updateField("duration", event.target.value)}
              className="mb-4 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
              placeholder="Ej. 5 horas"
            />

            <label className="mb-2 block font-black text-blue-950">Horas de sueño</label>
            <input
              value={form.sleep}
              onChange={(event) => updateField("sleep", event.target.value)}
              className="mb-4 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
              placeholder="Ej. 4"
            />

            <label className="mb-2 block font-black text-blue-950">Estado de ánimo</label>
            <select
              value={form.mood}
              onChange={(event) => updateField("mood", event.target.value)}
              className="mb-4 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
            >
              <option>Normal</option>
              <option>Tranquilo</option>
              <option>Cansado</option>
              <option>Estresado</option>
              <option>Ansioso</option>
              <option>Triste</option>
            </select>

            <label className="mb-2 block font-black text-blue-950">Medicamento tomado</label>
            <input
              value={form.medication}
              onChange={(event) => updateField("medication", event.target.value)}
              className="mb-4 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
              placeholder="Ej. Ninguno / Paracetamol"
            />

            <label className="mb-2 block font-black text-blue-950">Notas</label>
            <textarea
              value={form.notes}
              onChange={(event) => updateField("notes", event.target.value)}
              className="mb-4 min-h-24 w-full rounded-2xl border border-blue-100 p-3 outline-blue-300"
              placeholder="Ej. Empezó después de trabajar..."
            />

            <div className="flex flex-wrap gap-3">
              <button
                onClick={addRecord}
                className="rounded-2xl bg-gradient-to-r from-blue-800 to-cyan-600 px-5 py-3 font-black text-white shadow-lg shadow-blue-800/20"
              >
                Guardar registro
              </button>
              <button
                onClick={fillExample}
                className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3 font-black text-blue-800"
              >
                Ejemplo rápido
              </button>
            </div>
          </div>

          <div className="rounded-[2rem] border border-blue-100 bg-white/90 p-6 shadow-xl shadow-blue-900/5">
            <h2 className="mb-4 text-2xl font-black text-blue-950">Panel preventivo</h2>

            <div className="mb-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-3xl bg-slate-950 p-5 text-white">
                <p className="text-sm font-bold text-cyan-200">Registros</p>
                <p className="mt-2 text-4xl font-black">{records.length}</p>
              </div>
              <div className="rounded-3xl bg-slate-950 p-5 text-white">
                <p className="text-sm font-bold text-cyan-200">Intensidad prom.</p>
                <p className="mt-2 text-4xl font-black">{average}</p>
              </div>
              <div className="rounded-3xl bg-slate-950 p-5 text-white">
                <p className="text-sm font-bold text-cyan-200">Nivel</p>
                <p className="mt-2 text-3xl font-black">{globalRisk}</p>
              </div>
            </div>

            <div className="space-y-3">
              {records.length === 0 ? (
                <p className="rounded-2xl bg-blue-50 p-4 font-semibold text-slate-600">
                  Aún no hay registros. Agrega uno para comenzar.
                </p>
              ) : (
                records.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-3xl border border-blue-100 bg-sky-50/70 p-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-black text-blue-950">{item.symptom}</h3>
                        <p className="mt-1 text-sm font-semibold text-slate-500">
                          {item.date} · Intensidad {item.intensity}/10 · Duración: {item.duration}
                        </p>
                      </div>
                      <span className={`rounded-full border px-3 py-1 text-sm font-black ${riskClass(item.risk)}`}>
                        {item.risk}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      Sueño: {item.sleep} h · Estado: {item.mood} · Medicamento: {item.medication}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{item.notes}</p>

                    <button
                      onClick={() => deleteRecord(item.id)}
                      className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-black text-red-700"
                    >
                      Eliminar
                    </button>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-[2rem] border border-blue-100 bg-white/90 p-6 shadow-xl shadow-blue-900/5">
          <h2 className="mb-2 text-2xl font-black text-blue-950">
            Resumen para consulta médica
          </h2>
          <p className="mb-4 font-semibold text-slate-500">
            Se genera con los registros guardados en este navegador.
          </p>

          <div className="mb-4 flex flex-wrap gap-3">
            <button
              onClick={generateReport}
              className="rounded-2xl bg-blue-800 px-5 py-3 font-black text-white"
            >
              Generar resumen
            </button>
            <button
              onClick={copyReport}
              className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3 font-black text-blue-800"
            >
              Copiar resumen
            </button>
          </div>

          <pre className="min-h-60 whitespace-pre-wrap rounded-3xl bg-slate-950 p-5 leading-7 text-cyan-50">
            {report}
          </pre>
        </section>
      </div>
    </main>
  );
}