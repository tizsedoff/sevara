import { useEffect, useRef } from 'react';
import * as THREE from 'three';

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

    const GOLD = 0xc9a13b;
    const LIGHT = 0xecd07c;
    const group = new THREE.Group();
    scene.add(group);

    group.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 32, 20),
        new THREE.MeshBasicMaterial({ color: GOLD, wireframe: true, transparent: true, opacity: 0.22 })
      ),
      new THREE.Mesh(new THREE.SphereGeometry(2.38, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }))
    );

    const pts: number[] = [];
    for (let i = 0; i < 900; i++) {
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      pts.push(r * Math.cos(a) * 2.42, u * 2.42, r * Math.sin(a) * 2.42);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    group.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: LIGHT, size: 0.03, transparent: true, opacity: 0.85 })));

    const rings = [3.1, 3.6].map((rad, i) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(rad, 0.006, 8, 160),
        new THREE.MeshBasicMaterial({ color: i ? GOLD : LIGHT, transparent: true, opacity: 0.6 })
      );
      m.rotation.set(1.2 + i * 0.5, i * 0.7, 0);
      group.add(m);
      return m;
    });

    const dust: number[] = [];
    for (let i = 0; i < 700; i++) dust.push((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 14 - 2);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.Float32BufferAttribute(dust, 3));
    const dustPts = new THREE.Points(dg, new THREE.PointsMaterial({ color: GOLD, size: 0.025, transparent: true, opacity: 0.5 }));
    scene.add(dustPts);

    let mx = 0, my = 0, cx = 0, cy = 0, prog = 0;
    let px = 0, py = 0, ps = 1;
    const onMouse = (e: MouseEvent) => {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    };
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      prog = h > 0 ? scrollY / h : 0;
    };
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
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const wide = innerWidth > 880;
      cx += (mx - cx) * 0.05;
      cy += (my - cy) * 0.05;
      let tx = wide ? 3.2 - prog * 7.5 : 0;
      const ty = wide ? 0 : 1.6 - prog * 1.2;
      const ts = (wide ? 1 : 0.7) * (1 + Math.sin(prog * Math.PI) * 0.55);
      if (prog > 0.62 && wide) tx = -4 + (prog - 0.62) * 18;
      px += (tx - px) * 0.06;
      py += (ty - py) * 0.06;
      ps += (ts - ps) * 0.06;
      group.position.set(px, py, 0);
      group.scale.setScalar(ps);
      group.rotation.y = t * 0.12 + prog * 9 + cx * 0.8;
      group.rotation.x = cy * 0.5 + prog * 1.2;
      rings[0].rotation.z = t * 0.25;
      rings[1].rotation.z = -t * 0.18;
      dustPts.rotation.y = t * 0.01 + prog * 0.8;
      dustPts.position.y = prog * 3;
      renderer.render(scene, camera);
      if (!reduce) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const rescroll = () => { if (reduce) requestAnimationFrame(tick); };
    addEventListener('scroll', rescroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('mousemove', onMouse);
      removeEventListener('scroll', onScroll);
      removeEventListener('scroll', rescroll);
      removeEventListener('resize', onResize);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | undefined;
        mat?.dispose();
      });
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="gl" aria-hidden="true" />;
}
