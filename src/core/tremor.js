// Temblor visual de los orbes: desplazamiento suave y pequeño solo del dibujo (nunca de la física).
// Dos senos lentos con fase propia por orbe (sin números aleatorios: no altera ninguna semilla) y
// sin acumulación: el desplazamiento depende solo del tiempo y siempre queda dentro de ±amp.
const FREQ_X = 2.3; // Hz
const FREQ_Y = 3.1;

export function orbTremor(t, id, amp) {
  if (!amp) return { x: 0, y: 0 };
  const p = id * 2.399963; // ángulo áureo: cada orbe, una fase distinta
  return {
    x: amp * Math.sin(2 * Math.PI * FREQ_X * t + p),
    y: amp * Math.sin(2 * Math.PI * FREQ_Y * t + p * 1.7 + 1)
  };
}
