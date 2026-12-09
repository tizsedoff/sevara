import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const GOLD = 0xc9a13b;
const LIGHT = 0xecd07c;
const R = 2.4;

const toVec = (lat: number, lon: number, r: number) => {
  const phi = ((90 - lat) * Math.PI) / 180;
  const th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Globo 3D de fondo: rutas de envío desde China hacia el mundo. */
export default function Globe() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      canvas.style.display = 'none';
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 9;
    const globe = new THREE.Group();
    scene.add(globe);

    // esfera: núcleo oscuro + malla + atmósfera
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(R - 0.02, 48, 32), new THREE.MeshBasicMaterial({ color: 0x060606 })));
    globe.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R, 36, 24),
        new THREE.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true, opacity: 0.14 })
      )
    );
    globe.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.2, 48, 32),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'varying vec3 vN; void main(){ float i = pow(max(0.0, 0.68 - dot(vN, vec3(0.0, 0.0, 1.0))), 3.0); gl_FragColor = vec4(0.79, 0.63, 0.23, 1.0) * i; }',
        })
      )
    );

    // puntos sobre la superficie
    const pts: number[] = [];
    for (let i = 0; i < 1600; i++) {
      const v = toVec(Math.asin(Math.random() * 2 - 1) * (180 / Math.PI), Math.random() * 360 - 180, R + 0.012);
      pts.push(v.x, v.y, v.z);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    globe.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: LIGHT, size: 0.028, transparent: true, opacity: 0.8 })));

    // anillos orbitales
    const rings = [R * 1.32, R * 1.52].map((rad, i) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.004, 8, 200),
        new THREE.MeshBasicMaterial({ color: i ? GOLD : LIGHT, transparent: true, opacity: 0.45 })
      );
      m.rotation.set(1.25 + i * 0.45, i * 0.8, 0);
      globe.add(m);
      return m;
    });

    // rutas desde China
    const origin = toVec(31.2, 121.5, R);
    const dests: [number, number][] = [[-34.6, -58.4], [25.8, -80.2], [40.4, -3.7], [-33.9, 151.2], [51.5, -0.1]];
    const marker = (v: THREE.Vector3, s: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 12), new THREE.MeshBasicMaterial({ color: LIGHT }));
      m.position.copy(v);
      globe.add(m);
      return m;
    };
    const home = marker(origin, 0.07);
    const flyers: { m: THREE.Mesh; c: THREE.QuadraticBezierCurve3; o: number }[] = [];
    dests.forEach(([la, lo], i) => {
      const end = toVec(la, lo, R);
      marker(end, 0.04);
      const mid = origin.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(R * (1 + origin.distanceTo(end) * 0.16));
      const curve = new THREE.QuadraticBezierCurve3(origin, mid, end);
      globe.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)),
          new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.55 })
        )
      );
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      globe.add(dot);
      flyers.push({ m: dot, c: curve, o: i / dests.length });
    });

    // polvo de fondo
    const dust: number[] = [];
    for (let i = 0; i < 600; i++) dust.push((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 16 - 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    const dustPts = new THREE.Points(dg, new THREE.PointsMaterial({ color: GOLD, size: 0.022, transparent: true, opacity: 0.45 }));
    scene.add(dustPts);

    let mx = 0, my = 0, cx = 0, cy = 0, sy = 0;
    let px = 3, py = 0, ps = 1;
    const onMouse = (e: MouseEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
    const onScroll = () => { sy = scrollY; };
    const onResize = () => {
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    };
    addEventListener('mousemove', onMouse);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    onResize();
    onScroll();

    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = (now - t0) / 1000;
      const wide = innerWidth > 900;
      const hero = clamp(1 - sy / (innerHeight * 0.85));
      cx += (mx - cx) * 0.05;
      cy += (my - cy) * 0.05;

      const tx = wide ? lerp(5.6, 3.0, hero) : 0;
      const ty = wide ? 0 : lerp(3.4, 1.9, hero);
      const ts = (wide ? lerp(0.5, 1, hero) : lerp(0.42, 0.78, hero));
      px += (tx - px) * 0.07; py += (ty - py) * 0.07; ps += (ts - ps) * 0.07;
      globe.position.set(px, py, 0);
      globe.scale.setScalar(ps);
      globe.rotation.y = t * 0.14 + sy * 0.0011 + cx * 0.9;
      globe.rotation.x = 0.35 + cy * 0.5;
      rings[0].rotation.z = t * 0.22;
      rings[1].rotation.z = -t * 0.16;
      home.scale.setScalar(1 + Math.sin(t * 3) * 0.25);
      flyers.forEach((f) => f.m.position.copy(f.c.getPoint((t * 0.12 + f.o) % 1)));
      dustPts.rotation.y = t * 0.012 + sy * 0.0002;
      dustPts.position.y = sy * 0.0016;
      canvas.style.opacity = String(lerp(0.12, 1, hero));

      renderer.render(scene, camera);
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const redraw = () => { if (reduce) requestAnimationFrame(frame); };
    addEventListener('scroll', redraw, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('mousemove', onMouse);
      removeEventListener('scroll', onScroll);
      removeEventListener('scroll', redraw);
      removeEventListener('resize', onResize);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose();
      });
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="gl" aria-hidden="true" />;
}
