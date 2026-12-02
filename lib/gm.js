// GreenMile (GM): quem leva o celular monitorado em cada veículo do frete.
// saidas.gm = "MOTORISTA" | "ENTREGADOR" | null
// Regra automática: entregador "SEM APOIO" -> o GM fica com o motorista (sem precisar marcar).
export const semApoio = (e) => /^\s*SEM\s+APOIO\s*$/i.test(String(e || ""));

// -> { quem: "MOTORISTA" | "ENTREGADOR", auto: boolean } ou null (a definir)
export function gmDe(l) {
  if (!l) return null;
  if (l.gm === "MOTORISTA" && l.motorista) return { quem: "MOTORISTA", auto: false };
  if (l.gm === "ENTREGADOR" && l.entregador && !semApoio(l.entregador)) return { quem: "ENTREGADOR", auto: false };
  if (l.motorista && semApoio(l.entregador)) return { quem: "MOTORISTA", auto: true };
  return null;
}

// tem motorista e entregador, mas ninguém marcado como GM
export const gmADefinir = (l) => !!(l.motorista && l.entregador && !semApoio(l.entregador) && !gmDe(l));
