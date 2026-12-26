import { DEMO } from '../data';

/** Deja anotado en qué momento pasó cada cosa del arranque; se ve en las herramientas del navegador. */
export const marca = (nombre: string) => { try { performance.mark('sevara ' + nombre); } catch { /* navegador sin medición */ } };

/*
 * Medidor de la vista previa: escribiendo "medir" se recarga la página y muestra cuánto tardó cada etapa
 * en este equipo. "frio" obliga a la placa a preparar todo de nuevo, como en la primera visita.
 */
const K = 'sevara_medir';
export function medidor() {
  if (!DEMO) return;
  let modo = ''; try { modo = localStorage.getItem(K) || ''; } catch { return; }
  let tecleado = ''; addEventListener('keydown', (e) => { if ((e.target as Element).closest?.('input,textarea,select')) return; tecleado = (tecleado + e.key).slice(-5); const v = tecleado === 'medir' ? 'tibio' : tecleado.endsWith('frio') ? 'frio' : tecleado.endsWith('nada') ? '' : null; if (v === null) return; if (v) localStorage.setItem(K, v); else localStorage.removeItem(K); sessionStorage.removeItem('sevara_intro'); location.reload(); });
  if (!modo) return;
  if (modo === 'frio') { const p = WebGL2RenderingContext.prototype, o = p.shaderSource, n = Date.now(); p.shaderSource = function (s, t) { o.call(this, s, t + '\n// ' + n); }; localStorage.setItem(K, 'tibio'); }
  const d = document.createElement('pre'); d.style.cssText = 'position:fixed;left:8px;top:60px;z-index:99;margin:0;padding:8px 12px;background:#000c;color:#fff;font:12px/1.5 monospace;pointer-events:none;white-space:pre-wrap;max-width:60vw';
  const largos: string[] = []; let ant = performance.now(), n = 0, desde = ant, fps = 0, peor = 0, peorV = 0;
  const f = (t: number) => { const ms = t - ant; ant = t; n++; peorV = Math.max(peorV, ms); if (ms > 60 && largos.length < 40) largos.push(`${(t / 1000).toFixed(1)}s:${ms.toFixed(0)}`); if (t - desde > 1000) { fps = (n * 1000) / (t - desde); peor = peorV; peorV = n = 0; desde = t; } requestAnimationFrame(f); }; requestAnimationFrame(f);
  setInterval(() => { if (!d.isConnected) document.body.append(d); let m = ''; try { m = localStorage.getItem('sevara_medida') || ''; } catch { /* nada */ }
    d.textContent = `${modo}  ahora ${fps.toFixed(0)} cps, peor cuadro ${peor.toFixed(0)} ms  ${m}\n${performance.getEntriesByType('mark').filter((x) => x.name.startsWith('sevara')).map((x) => `${x.name.slice(7)} ${(x.startTime / 1000).toFixed(2)}s`).join('  ')}\nlargos: ${largos.join(' ')}`; }, 500);
}
