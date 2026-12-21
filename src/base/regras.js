const cfg = async (db, k) => {
  try {
    const r = await db.prepare("SELECT v FROM config WHERE k=?").bind(k).first();
    return r ? JSON.parse(r.v) : null;
  } catch (e) {
    return null;
  }
};
const cut = (v, n) => {
  if (typeof v !== "string" && typeof v !== "number") return "";
  return String(v)
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim()
    .slice(0, n);
};
const waOk = (w) => {
  let d = String(w);
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  return (d.length === 10 || d.length === 11) && /^[1-9][1-9]/.test(d) && (d.length === 10 || d[2] === "9");
};
const ST = ["Novo", "Em contato", "Agendado", "Concluído", "Cancelado", "Não compareceu"];
const ATIVO = "('Novo','Em contato','Agendado')";
/* V30: preços avulsos e catálogo padrão de pacotes (a Yasmim pode editar no painel: menu Pacotes). */
const PRECOS = {
  "Massagem relaxante + Ventosaterapia": 60,
  "Liberação miofascial + Ventosaterapia": 80,
  "Ventosa + Liberação + Dry needling": 120
};
/* V38 — Ficha de saúde: as 10 situações de "Quem não pode fazer?" (mesma ordem do site). */
const FICHA_COND = [
  "gestante",
  "pressao",
  "diabetes",
  "medicamento",
  "anticoagulante",
  "alergia_pele",
  "lesao_pele",
  "cirurgia",
  "febre",
  "outra"
];
const fichaLimpa = (b) => {
  const c = Array.isArray(b.condicoes)
      ? [...new Set(b.condicoes.map(String).filter((x) => FICHA_COND.includes(x)))]
      : [],
    d = Number(b.dor);
  return {
    condicoes: c,
    queixa: cut(b.queixa, 500),
    regioes: cut(b.regioes, 200),
    medicamentos: cut(b.medicamentos, 300),
    alergias: cut(b.alergias, 200),
    cirurgias: cut(b.cirurgias, 300),
    outras: cut(b.outras, 500),
    emergencia: cut(b.emergencia, 120),
    dor: b.dor !== "" && b.dor != null && Number.isInteger(d) && d >= 0 && d <= 10 ? d : null
  };
};
const googleOk = (u) => {
  try {
    const x = new URL(String(u || ""));
    return (
      x.protocol === "https:" &&
      String(u).length <= 300 &&
      /^(g\.page|maps\.app\.goo\.gl|goo\.gl|(www\.|search\.|maps\.)?google\.com(\.br)?)$/.test(x.hostname)
    );
  } catch (e) {
    return false;
  }
};
const NOMES = {
  "Massagem relaxante + Ventosaterapia": "Relaxamento Terapêutico",
  "Liberação miofascial + Ventosaterapia": "Alívio e Recuperação",
  "Ventosa + Liberação + Dry needling": "Recuperação Integrada"
};
const PLANOS = [
  ["essencial", "Essencial", 4, 45],
  ["equilibrio", "Equilíbrio", 8, 90],
  ["completo", "Completo", 12, 120]
];
const CATPAD = {
  "Massagem relaxante + Ventosaterapia": [220, 420, 600],
  "Liberação miofascial + Ventosaterapia": [300, 590, 870],
  "Ventosa + Liberação + Dry needling": [460, 900, 1320]
};

export { cfg, cut, waOk, ST, ATIVO, PRECOS, FICHA_COND, fichaLimpa, googleOk, NOMES, PLANOS, CATPAD };
