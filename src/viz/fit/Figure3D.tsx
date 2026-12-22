// The live 3D fit figure. Renders on demand only: when heat, marks, side, a drag or the size change, never in a loop.
// Drag turns it around the vertical axis, directly, with no inertia, zoom, pan or autorotate (DESIGN.md motion rules).
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { LIGHT, SHADE, loadFit, type Fit, type FitOpts } from "./fit";

export type Side = "front" | "back";
type Props = {
  heat: Record<string, number>; // figure muscle name -> 0..1
  untested: string[];
  selected: string[];
  side: Side;
  onSide?: (s: Side) => void; // the side nearer the camera changed by dragging
  look: FitOpts;
  width: number;
  height: number;
  shiftX?: number; // move the figure left by this many px, leaving room beside it
};

const TURN = -0.35; // a slight three-quarter turn shows the body's depth
const yawFor = (s: Side) => (s === "front" ? TURN : Math.PI + TURN);
const sideOf = (yaw: number): Side => (Math.cos(yaw - TURN) >= 0 ? "front" : "back");

export function Figure3D(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const st = useRef<{ fit?: Fit; turn?: THREE.Group; draw?: () => void; yaw: number; side: Side }>({ yaw: yawFor(props.side), side: props.side });

  useEffect(() => {
    const { width, height, shiftX = 0, look } = latest.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height);
    const canvas = renderer.domElement;
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y"; // vertical swipes scroll the page; sideways drags turn the figure
    host.current!.append(canvas);

    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(...SHADE));
    const sun = new THREE.DirectionalLight(...LIGHT);
    sun.position.set(2.4, 2.6, 2.2);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 50);
    camera.position.set(0, 0.95, 3.3);
    camera.lookAt(0, 0.7, 0);
    if (shiftX) camera.setViewOffset(width, height, shiftX, 0, width, height);
    const turn = new THREE.Group(); // body() owns the figure's own rotation, so the turn lives on a parent
    scene.add(turn);

    const s = st.current;
    s.turn = turn;
    s.draw = () => { turn.rotation.y = s.yaw; renderer.render(scene, camera); };

    let alive = true;
    loadFit(look).then((fit) => {
      if (!alive) return;
      fit.pose(fit.body({}));
      turn.add(fit.figure);
      s.fit = fit;
      sync();
    });

    let dragX: number | null = null;
    const down = (e: PointerEvent) => { dragX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; };
    const move = (e: PointerEvent) => {
      if (dragX == null) return;
      s.yaw += (e.clientX - dragX) * 0.012;
      dragX = e.clientX;
      const now = sideOf(s.yaw);
      if (now !== s.side) { s.side = now; latest.current.onSide?.(now); }
      s.draw?.();
    };
    const up = () => { dragX = null; canvas.style.cursor = "grab"; };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);

    return () => {
      alive = false;
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  // Push the latest data into the figure and draw one frame.
  function sync() {
    const s = st.current, p = latest.current;
    if (!s.fit) return;
    if (p.side !== s.side) { s.side = p.side; s.yaw = yawFor(p.side); } // a side picked outside: cut to it (no camera travel)
    s.fit.heat(p.heat);
    s.fit.mark({ untested: p.untested, selected: p.selected });
    s.draw?.();
  }
  useEffect(sync, [props.heat, props.untested, props.selected, props.side]);

  return <div ref={host} style={{ width: props.width, height: props.height }} />;
}
