import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Motion } from '../data/motion.ts';

function disposeModel(model: THREE.Object3D) {
  model.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
        material.dispose();
      });
    }
  });
}

/** One viewer per visible exercise; animations pause when offscreen or the tab is hidden. */
export default function MotionViewer({ motion, name, onError, dark = false }: { motion: Motion; name: string; onError: () => void; dark?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { onError(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const onContextLost = (event: Event) => { event.preventDefault(); onError(); };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(dark ? '#20252a' : '#f2f0eb');
    scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.5));
    const light = new THREE.DirectionalLight(0xffffff, 2);
    light.position.set(3, 6, 4); scene.add(light);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false; controls.enableDamping = true;
    let mixer: THREE.AnimationMixer | undefined;
    let model: THREE.Object3D | undefined;
    let alive = true, visible = true, frame = 0, previous = 0;
    const observer = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; });
    observer.observe(el);
    const resize = () => {
      const width = el.clientWidth || 300, height = el.clientHeight || 240;
      renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(el); resize();
    const animate = (time: number) => {
      frame = requestAnimationFrame(animate);
      const delta = previous ? Math.min((time - previous) / 1000, 0.05) : 0; previous = time;
      if (!visible || document.hidden) return;
      mixer?.update(delta); controls.update(); renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(animate);
    const url = `${import.meta.env.BASE_URL}motion/${motion.source}/${motion.file}`;
    new GLTFLoader().load(url, (gltf) => {
      if (!alive) { disposeModel(gltf.scene); return; }
      model = gltf.scene; scene.add(model);
      const bounds = new THREE.Box3().setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = Math.max(bounds.getSize(new THREE.Vector3()).length(), 1);
      controls.target.copy(center);
      camera.position.copy(center).add(new THREE.Vector3(size * 0.8, size * 0.4, size * 1.2));
      camera.near = size / 100; camera.far = size * 20; camera.updateProjectionMatrix(); controls.update();
      const clip = motion.clip ? THREE.AnimationClip.findByName(gltf.animations, motion.clip) : gltf.animations[0];
      if (!clip) { onError(); return; }
      mixer = new THREE.AnimationMixer(model);
      const action = mixer.clipAction(clip); action.play();
      action.paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
      actionRef.current = action; setLoading(false);
    }, undefined, () => { if (alive) onError(); });
    return () => {
      alive = false; actionRef.current = null; cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect();
      mixer?.stopAllAction(); controls.dispose();
      if (model) disposeModel(model);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [motion, onError, dark]);
  const toggle = () => { const next = !playing; setPlaying(next); if (actionRef.current) actionRef.current.paused = !next; };
  return <div className="motion-viewer">
    <div ref={host} className="motion-canvas" role="img" aria-label={`${name} 3D 동작 참고 시범. 손가락으로 돌려 볼 수 있어요.`} />
    {loading && <p className="small muted">3D 동작을 불러오는 중…</p>}
    <div className="row between"><span className="tiny muted">손가락으로 회전 · 두 손가락으로 확대</span><button className="btn sm" type="button" onClick={toggle} disabled={loading}>{playing ? '일시정지' : '재생'}</button></div>
    <p className="tiny muted">단순화한 3D 참고 동작입니다. 체형과 기구에 맞게 조절하세요.</p>
  </div>;
}
