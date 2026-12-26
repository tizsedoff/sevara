/*
 * La intro: el logo se dibuja (lo hace el HTML, antes de que cargue nada), coincide con la
 * escena 3D vista desde arriba, y la cámara baja hasta mostrar la tienda. Un toque la saltea.
 */
const raiz = document.documentElement;
const MIN = 2100;
let apuro = false, seguir: ((rapido?: boolean) => void) | null = null, espera = 0;

export const conIntro = () => raiz.dataset.intro === 'dibujo';

export function terminar() {
  if (!raiz.dataset.intro) return;
  delete raiz.dataset.intro;
  for (const e of GESTOS) removeEventListener(e, saltear);
  try { sessionStorage.setItem('sevara_intro', '1'); } catch { /* la próxima se ve de nuevo */ }
}

/** La escena está lista: se espera a que el logo termine de dibujarse y se pasa a 3D. */
export function abrir(f: (rapido?: boolean) => void) {
  const empezar = () => {
    if (!conIntro()) return f(true);
    seguir = f; f(apuro);
    // el nombre viaja hasta su lugar en el encabezado
    const de = document.querySelector<HTMLElement>('#intro p'), a = document.querySelector<HTMLElement>('.top .logo span');
    if (de && a) {
      const x = de.getBoundingClientRect(), y = a.getBoundingClientRect(), k = y.height / x.height;
      de.animate([{ transform: 'none' }, { transform: `translate(${y.left - x.left}px, ${y.top - x.top}px) scale(${k})` }], { duration: apuro ? 420 : 1150, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' });
    }
    raiz.dataset.intro = 'abre';
  };
  seguir = () => { clearTimeout(espera); empezar(); };
  espera = window.setTimeout(empezar, apuro ? 0 : Math.max(350, MIN - performance.now()));
}

const GESTOS = ['pointerdown', 'wheel', 'keydown'] as const;
function saltear() { apuro = true; seguir?.(true); }
if (conIntro()) for (const e of GESTOS) addEventListener(e, saltear, { passive: true });
