window.__ui.faltamPk = function (k) {
  return Math.max(0, (Number(k.total) || 0) - (Number(k.consumidas) || 0));
};
window.__ui.prazoPk = function (k) {
  var st = k.status,
    v = Number(k.validade) || 0;
  if (st === "aguardando_pagamento" || st === "em_conferencia")
    return v ? { t: "Validade de " + v + (v === 1 ? " dia" : " dias") + " após o pagamento", tom: "" } : null;
  if (!k.vence || ["concluido", "cancelado", "encerrado_devolucao"].indexOf(st) > -1) return null;
  var hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10),
    d = Math.round((Date.parse(k.vence) - Date.parse(hoje)) / 864e5),
    dt = String(k.vence).split("-").reverse().join("/");
  if (d < 0) return { t: "Venceu em " + dt, tom: "err", d: d };
  return {
    t:
      (d === 0 ? "Vence hoje" : d === 1 ? "Vence amanhã" : "Vence em " + d + " dias") +
      " (" +
      dt +
      ")" +
      (Number(k.prorrogado) ? " · prorrogado" : ""),
    tom: d <= 7 ? "warn" : "",
    d: d
  };
};
