// One exercise done by the 3D figure on its equipment, rep after rep, with the muscles it works lit. Runs only while it is
// on screen and not paused. Drag turns the view around the vertical axis, like Figure3D: no inertia, zoom or pan.
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { labelStyle } from "../../components/ui";
import { Icon } from "../../components/Icon";
import { C } from "../../theme";
import { LIGHT, SHADE, loadFit } from "./fit";
import { loadGym } from "./gym";
import { LIFTS, buildLift, rep } from "./lifts";
import { FIG_LOOK, liftHeat } from "./muscleFigure";

const FOV = 28;
const WIDE = 1.25; // the lifts are framed for this width to height; a narrower box steps the camera back
const STILL = 1.6; // seconds into a rep: the stretched end, where the position is clearest

export default function LiftFigure({ exerciseId, onFail }: { exerciseId: string; onFail: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const run = useRef<(on: boolean) => void>();
  const on = useRef(playing);
  on.current = playing;
  const ex = EXERCISE_BY_ID[exerciseId];

  useEffect(() => {
    const box = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    const canvas = renderer.domElement;
    Object.assign(canvas.style, { display: "block", cursor: "grab", touchAction: "pan-y" }); // vertical swipes scroll the page
    box.append(canvas);

    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(...SHADE));
    const sun = new THREE.DirectionalLight(...LIGHT);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 9 });
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 0.02;
    scene.add(sun, sun.target);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ color: "#04141C", opacity: 0.45 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const room = new THREE.Group();
    scene.add(floor, room);

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
    const at = new THREE.Vector3(...LIFTS[exerciseId].view[1]);
    const from = new THREE.Vector3(...LIFTS[exerciseId].view[0]).sub(at);
    let yaw = 0, time = STILL, last = 0, frame = 0, seen = true, alive = true;
    let show: ((t: number) => void) | undefined;

    const draw = () => {
      if (!show) return;
      const off = from.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
      camera.position.copy(at).addScaledVector(off, Math.max(1, WIDE / camera.aspect));
      camera.lookAt(at);
      off.setY(0).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, 0.95); // the light stays over the viewer's shoulder
      sun.target.position.copy(at);
      sun.position.copy(at).addScaledVector(off, 3).add(new THREE.Vector3(0, 2.8, 0));
      show(time);
      renderer.render(scene, camera);
    };
    const tick = (now: number) => {
      time += Math.min((now - last) / 1000, 0.05);
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    };
    run.current = (want) => {
      cancelAnimationFrame(frame);
      if (!want || !seen || !show) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    Promise.all([loadFit(FIG_LOOK), loadGym()]).then(([fit, gym]) => {
      if (!alive) return;
      scene.add(fit.figure);
      const pose = buildLift(exerciseId, fit, gym, room);
      const heat = Object.entries(liftHeat(ex));
      show = (t) => {
        const { k, effort } = rep(t);
        fit.pose(fit.body(pose(k)));
        fit.heat(Object.fromEntries(heat.map(([m, h]) => [m, h * effort])));
      };
      draw();
      run.current?.(on.current);
    }).catch((e) => { console.error(e); if (alive) onFail(); });

    const size = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = box;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    });
    size.observe(box);
    const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run.current?.(on.current); });
    sight.observe(box);

    let dragX: number | null = null;
    const down = (e: PointerEvent) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; };
    const move = (e: PointerEvent) => {
      if (dragX == null) return;
      yaw -= (e.clientX - dragX) * 0.012;
      dragX = e.clientX;
      draw();
    };
    const up = () => { dragX = null; canvas.style.cursor = "grab"; };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [exerciseId]);

  useEffect(() => run.current?.(playing), [playing]);

  return (
    <div style={{ position: "relative", height: "100%" }}>
      <div ref={host} role="img" aria-label={`${ex.name}, shown rep by rep`} style={{ height: "100%" }} />
      <div style={{ ...labelStyle, position: "absolute", left: 24, bottom: 14, pointerEvents: "none" }}>Drag to turn</div>
      <button
        className="pk-press"
        onClick={() => setPlaying(!playing)}
        aria-label={playing ? "Pause" : "Play"}
        style={{ position: "absolute", right: 12, bottom: 4, width: 44, height: 44, border: "none", background: "none", color: C.inkDust, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <Icon name={playing ? "pause" : "play"} size={20} fill={!playing} />
      </button>
    </div>
  );
}
