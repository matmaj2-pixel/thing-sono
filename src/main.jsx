import React, { useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const wellsItems = [
  ["activeCancer", "Aktywny nowotwór", 1],
  ["paralysis", "Niedowład / unieruchomienie", 1],
  ["bedridden", "Unieruchomienie >3 dni / operacja <4 tyg.", 1],
  ["tenderness", "Bolesność wzdłuż żył głębokich", 1],
  ["entireLeg", "Obrzęk całej kończyny", 1],
  ["calfDiff", "Różnica obwodu łydki >3 cm", 1],
  ["pitting", "Obrzęk ciastowaty", 1],
  ["collateral", "Żyły powierzchowne krążenia obocznego", 1],
  ["previousDvt", "Przebyta ZŻG", 1],
  ["alternative", "Inna diagnoza bardziej prawdopodobna", -2],
];

const pepsItems = [
  ["lungDisease", "Przewlekła choroba płuc", -1],
  ["hr80", "Tętno <80/min", -1],
  ["male", "Płeć męska", 2],
  ["estrogen", "Estrogenoterapia", 2],
  ["priorVte", "ŻChZZ w wywiadzie", 2],
  ["syncope", "Omdlenie", 2],
  ["immobilization", "Unieruchomienie / zabieg <4 tyg.", 2],
  ["spo2", "SpO2 <95%", 3],
  ["legPain", "Ból łydki / obrzęk jednostronny", 3],
  ["peLikely", "PE najbardziej prawdopodobne", 5],
];

const capriniItems = [
  ["age41", "Wiek 41–60", 1],
  ["age61", "Wiek 61–74", 2],
  ["age75", "Wiek ≥75", 3],
  ["minorSurgery", "Niewielki zabieg chirurgiczny", 1],
  ["majorSurgery", "Duży zabieg >45 min", 2],
  ["varicose", "Żylaki", 1],
  ["edema", "Obrzęk kończyn dolnych", 1],
  ["obesity", "BMI >25", 1],
  ["copd", "POChP", 1],
  ["cancer", "Nowotwór", 2],
  ["priorVte", "Przebyta ŻChZZ", 3],
  ["family", "Wywiad rodzinny ŻChZZ", 3],
  ["thrombophilia", "Trombofilia", 3],
  ["fracture", "Złamanie biodra / KD", 5],
];

function score(items, values) {
  return items.reduce((s, [id, , pts]) => s + (values[id] ? pts : 0), 0);
}

function downloadFile(filename, content, type = "application/json;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function Section({ title, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Input(props) {
  return <input className="input" {...props} />;
}

function SignatureBox({ label }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const start = (e) => {
    e.preventDefault();
    drawing.current = true;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const p = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const end = () => {
    drawing.current = false;
  };

  const draw = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const p = getPoint(e);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "black";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const clear = () => {
    const canvas = canvasRef.current;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  };

  return (
    <div className="signature-wrap">
      <div className="hint">Podpis działa myszką, palcem i rysikiem na tablecie.</div>
      <div className="signature-label">{label}</div>
      <canvas
        ref={canvasRef}
        width={700}
        height={180}
        className="signature"
        onMouseDown={start}
        onMouseUp={end}
        onMouseMove={draw}
        onMouseLeave={end}
        onTouchStart={start}
        onTouchEnd={end}
        onTouchMove={draw}
      />
      <button type="button" className="secondary" onClick={clear}>Wyczyść podpis</button>
    </div>
  );
}

function App() {
  const [patient, setPatient] = useState({
    id: "",
    firstName: "",
    lastName: "",
    age: "",
    birthDate: "",
    visitDate: new Date().toISOString().slice(0, 10),
    sex: "",
    address: "",
    diagnosis: "",
  });

  const [labs, setLabs] = useState({ hgb: "", hct: "", plt: "", aptt: "", inr: "", ddimer: "", crp: "" });
  const [ultrasound, setUltrasound] = useState({ ceap: "", side: "", position: "", notes: "" });
  const [wells, setWells] = useState({});
  const [caprini, setCaprini] = useState({});
  const [peps, setPeps] = useState({});
  const [records, setRecords] = useState([]);

  const wellsScore = useMemo(() => score(wellsItems, wells), [wells]);
  const capriniScore = useMemo(() => score(capriniItems, caprini), [caprini]);
  const pepsScore = useMemo(() => score(pepsItems, peps), [peps]);

  const setPatientField = (k, v) => setPatient((p) => ({ ...p, [k]: v }));
  const setLabField = (k, v) => setLabs((p) => ({ ...p, [k]: v }));
  const setUsgField = (k, v) => setUltrasound((p) => ({ ...p, [k]: v }));

  const patientRecord = {
    patient,
    labs,
    ultrasound,
    scores: { wells: wellsScore, caprini: capriniScore, peps4: pepsScore },
    raw: { wells, caprini, peps },
    createdAt: new Date().toISOString(),
  };

  const savePatient = () => {
    setRecords((prev) => [patientRecord, ...prev]);
    alert("Pacjent zapisany lokalnie w tej sesji aplikacji.");
  };

  const exportJson = () => downloadFile(`pacjent_${patient.id || patient.lastName || "rekord"}.json`, JSON.stringify(patientRecord, null, 2));

  const exportAnonymousCsv = () => {
    const headers = ["id_badania", "wiek", "plec", "hgb", "hct", "plt", "aptt", "inr", "d_dimery", "crp", "wells", "caprini", "4peps", "ceap", "strona_usg", "pozycja_usg"];
    const row = [patient.id, patient.age, patient.sex, labs.hgb, labs.hct, labs.plt, labs.aptt, labs.inr, labs.ddimer, labs.crp, wellsScore, capriniScore, pepsScore, ultrasound.ceap, ultrasound.side, ultrasound.position];
    downloadFile("eksport_anonimowy.csv", [headers, row].map((r) => r.map(csvEscape).join(";")).join("\n"), "text/csv;charset=utf-8");
  };

  const renderChecklist = (items, state, setter) => (
    <div className="check-grid">
      {items.map(([id, label, pts]) => (
        <label key={id} className="check-item">
          <input type="checkbox" checked={!!state[id]} onChange={(e) => setter((s) => ({ ...s, [id]: e.target.checked }))} />
          <span>{label}</span>
          <b>{pts > 0 ? `+${pts}` : pts}</b>
        </label>
      ))}
    </div>
  );

  return (
    <main className="page">
      <div className="topbar">
        <div>
          <h1>ThinkSono Registry</h1>
          <p>Baza naukowa pacjentów — DVT / PE / USG / skale / zgody</p>
        </div>
        <div className="actions">
          <button type="button" className="secondary" onClick={exportAnonymousCsv}>Eksport anonimowy Excel/CSV</button>
          <button type="button" className="secondary" onClick={exportJson}>Eksport jednego pliku pacjenta</button>
          <button type="button" className="primary" onClick={savePatient}>Zapisz pacjenta</button>
        </div>
      </div>

      <div className="grid two">
        <Section title="Dane pacjenta">
          <div className="grid two smallgap">
            <Field label="ID badania"><Input value={patient.id} onChange={(e) => setPatientField("id", e.target.value)} /></Field>
            <Field label="Data badania"><Input type="date" value={patient.visitDate} onChange={(e) => setPatientField("visitDate", e.target.value)} /></Field>
            <Field label="Imię"><Input value={patient.firstName} onChange={(e) => setPatientField("firstName", e.target.value)} /></Field>
            <Field label="Nazwisko"><Input value={patient.lastName} onChange={(e) => setPatientField("lastName", e.target.value)} /></Field>
            <Field label="Wiek"><Input value={patient.age} onChange={(e) => setPatientField("age", e.target.value)} /></Field>
            <Field label="Data urodzenia"><Input type="date" value={patient.birthDate} onChange={(e) => setPatientField("birthDate", e.target.value)} /></Field>
            <Field label="Płeć"><Input value={patient.sex} onChange={(e) => setPatientField("sex", e.target.value)} /></Field>
            <Field label="Adres"><Input value={patient.address} onChange={(e) => setPatientField("address", e.target.value)} /></Field>
            <Field label="Rozpoznanie"><Input value={patient.diagnosis} onChange={(e) => setPatientField("diagnosis", e.target.value)} /></Field>
          </div>
        </Section>

        <Section title="Badania laboratoryjne">
          <div className="grid two smallgap">
            <Field label="HGB"><Input value={labs.hgb} onChange={(e) => setLabField("hgb", e.target.value)} placeholder="g/dl" /></Field>
            <Field label="HCT"><Input value={labs.hct} onChange={(e) => setLabField("hct", e.target.value)} placeholder="%" /></Field>
            <Field label="PLT"><Input value={labs.plt} onChange={(e) => setLabField("plt", e.target.value)} placeholder="tys./µl" /></Field>
            <Field label="APTT"><Input value={labs.aptt} onChange={(e) => setLabField("aptt", e.target.value)} placeholder="s" /></Field>
            <Field label="INR"><Input value={labs.inr} onChange={(e) => setLabField("inr", e.target.value)} /></Field>
            <Field label="D-dimery"><Input value={labs.ddimer} onChange={(e) => setLabField("ddimer", e.target.value)} /></Field>
            <Field label="CRP"><Input value={labs.crp} onChange={(e) => setLabField("crp", e.target.value)} placeholder="mg/l" /></Field>
          </div>
        </Section>
      </div>

      <Section title="Wyniki automatyczne">
        <div className="score-grid">
          <div><span>Wells DVT</span><strong>{wellsScore}</strong></div>
          <div><span>Caprini</span><strong>{capriniScore}</strong></div>
          <div><span>4PEPS</span><strong>{pepsScore}</strong></div>
        </div>
      </Section>

      <Section title="Skala Wells DVT">{renderChecklist(wellsItems, wells, setWells)}</Section>
      <Section title="Skala Capriniego">{renderChecklist(capriniItems, caprini, setCaprini)}</Section>
      <Section title="4PEPS">{renderChecklist(pepsItems, peps, setPeps)}</Section>

      <Section title="CEAP / USG">
        <div className="grid two smallgap">
          <Field label="CEAP"><Input value={ultrasound.ceap} onChange={(e) => setUsgField("ceap", e.target.value)} /></Field>
          <Field label="Strona"><Input value={ultrasound.side} onChange={(e) => setUsgField("side", e.target.value)} placeholder="prawa / lewa" /></Field>
          <Field label="Pozycja"><Input value={ultrasound.position} onChange={(e) => setUsgField("position", e.target.value)} placeholder="stojąca / leżąca" /></Field>
          <Field label="Uwagi"><Input value={ultrasound.notes} onChange={(e) => setUsgField("notes", e.target.value)} /></Field>
        </div>
      </Section>

      <Section title="RODO uczestnika">
        <div className="document">
          <p><b>Pacjent:</b> {patient.firstName} {patient.lastName}</p>
          <p><b>Data:</b> {patient.visitDate}</p>
          <p>Wyrażam zgodę na przetwarzanie danych osobowych podanych w dokumentacji badania dotyczącego projektu ThinkSono oraz diagnostyki zakrzepicy żył głębokich.</p>
          <p>Przyjmuję do wiadomości informacje wynikające z obowiązku informacyjnego zgodnie z art. 13 RODO.</p>
        </div>
        <SignatureBox label="Podpis uczestnika" />
      </Section>

      <Section title="Zgoda na udział w badaniu">
        <div className="document">
          <p><b>Nazwisko i imię osoby badanej:</b> {patient.firstName} {patient.lastName}</p>
          <p><b>Wiek:</b> {patient.age}</p>
          <p><b>Adres:</b> {patient.address}</p>
          <p>Oświadczam, że zostałem/am poinformowany/a o celu i sposobie przeprowadzenia badania oraz świadomie wyrażam dobrowolną zgodę na udział w projekcie badawczym.</p>
        </div>
        <SignatureBox label="Podpis badanego / opiekuna prawnego" />
      </Section>

      <Section title={`Zapisane lokalnie: ${records.length}`}>
        {records.length === 0 ? <p className="muted">Brak zapisanych rekordów w tej sesji.</p> : records.map((r, i) => <div className="record" key={i}>{r.patient.id} — {r.patient.firstName} {r.patient.lastName}</div>)}
      </Section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
