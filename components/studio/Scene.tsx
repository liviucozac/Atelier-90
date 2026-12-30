"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Html } from "@react-three/drei";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useAllMaterials, useRoom, wallFinish, type Placed } from "@/lib/store";
import { buildRoom, outwardNormal, polygonArea, pointInPolygon, wallLength, type Pt, type Wall } from "@/lib/shapes";
import { getProduct } from "@/lib/catalog";
import { tileTexture } from "@/lib/textures";
import { FurnitureModel } from "./FurnitureModels";
import { light } from "@/lib/light";
import { useT } from "@/components/Lang";

const T = 0.12; // wall thickness, metres

type Seg = {
  a: Pt; b: Pt; wall: Wall;
  extA: number; extB: number;
  u0: number; // running length along the wall (m) for continuous tile UVs on curved walls
  n: { x: number; z: number };
};

type RoomCtx = { segs: Seg[]; H: number; outline: Pt[] };
const Ctx = createContext<RoomCtx>({ segs: [], H: 2.7, outline: [] });

/** Is the camera on the outer side of this wall? (then the wall is hidden — dollhouse view) */
function facesCamera(cam: THREE.Vector3, px: number, pz: number, n: { x: number; z: number }) {
  return (cam.x - px) * n.x + (cam.z - pz) * n.z >= 0.15;
}

/** Ray vs. inner wall faces. Returns the closest hit on a wall that isn't hidden. */
function hitWalls(ray: THREE.Ray, segs: Seg[], H: number) {
  let best: { p: THREE.Vector3; n: { x: number; z: number }; t: number } | null = null;
  const o = ray.origin, d = ray.direction;
  for (const s of segs) {
    const ax = s.a.x / 100, az = s.a.z / 100, bx = s.b.x / 100, bz = s.b.z / 100;
    const denom = d.x * s.n.x + d.z * s.n.z;
    if (denom <= 1e-4) continue; // only walls we look at from the inside
    if (facesCamera(o, (ax + bx) / 2, (az + bz) / 2, s.n)) continue;
    const t = ((ax - o.x) * s.n.x + (az - o.z) * s.n.z) / denom;
    if (t <= 0 || (best && t >= best.t)) continue;
    const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t;
    const L = Math.hypot(bx - ax, bz - az);
    const along = ((px - ax) * (bx - ax) + (pz - az) * (bz - az)) / L;
    if (along < -0.01 || along > L + 0.01 || py < 0 || py > H) continue;
    best = { p: new THREE.Vector3(px, py, pz), n: s.n, t };
  }
  return best;
}

/* ---------------- walls ---------------- */

function useMeterPlane(w: number, h: number, u0: number) {
  return useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * w, uv.getY(i) * h);
    uv.needsUpdate = true;
    return g;
  }, [w, h, u0]);
}

function WallSegment({ seg }: { seg: Seg }) {
  const { H } = useContext(Ctx);
  const group = useRef<THREE.Group>(null);
  const { selection, select, grout } = useRoom();
  const own = useRoom((s) => s.walls[seg.wall.id]);
  const defaultPaint = useRoom((s) => s.defaultPaint);
  const finish = useMemo(() => wallFinish({ walls: { [seg.wall.id]: own ?? {} }, defaultPaint }, seg.wall.id), [own, defaultPaint, seg.wall.id]);
  const mats = useAllMaterials();
  const tileMat = finish.tile ? mats.find((m) => m.id === finish.tile!.id) : undefined;
  const tileH = finish.tile ? Math.min(finish.tile.height / 100, H) : 0;
  const tex = useMemo(() => (tileMat ? tileTexture(tileMat, grout) : null), [tileMat, grout]);
  const selected = selection?.kind === "wall" && selection.id === seg.wall.id;

  const g = useMemo(() => {
    const ax = seg.a.x / 100, az = seg.a.z / 100, bx = seg.b.x / 100, bz = seg.b.z / 100;
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const shift = (seg.extB - seg.extA) / 2;
    return {
      len,
      boxLen: len + seg.extA + seg.extB,
      box: new THREE.Vector3((ax + bx) / 2 + seg.n.x * (T / 2) + ux * shift, H / 2, (az + bz) / 2 + seg.n.z * (T / 2) + uz * shift),
      mid: { x: (ax + bx) / 2, z: (az + bz) / 2 },
      rotY: Math.atan2(-dz, dx),
    };
  }, [seg, H]);

  const tilePlane = useMeterPlane(g.len, Math.max(tileH, 0.001), seg.u0);

  useFrame(({ camera }) => {
    if (group.current) group.current.visible = !facesCamera(camera.position, g.mid.x, g.mid.z, seg.n);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 5 || !group.current?.visible) return;
    e.stopPropagation();
    select({ kind: "wall", id: seg.wall.id });
  };

  return (
    <>
      <group ref={group}>
        <mesh position={g.box} rotation={[0, g.rotY, 0]} castShadow receiveShadow onClick={onClick}>
          <boxGeometry args={[g.boxLen, H, T]} />
          {/* no tint when selected: the colour you pick must look like itself. The label and the red base line show the choice. */}
          <meshStandardMaterial color={finish.paint} roughness={0.92} />
        </mesh>
        {tex && tileH > 0 && (
          // tile surface sits 3 mm in front of the inner wall face; plane faces into the room
          <mesh
            geometry={tilePlane}
            position={[g.mid.x - seg.n.x * 0.003, tileH / 2, g.mid.z - seg.n.z * 0.003]}
            rotation={[0, Math.atan2(-seg.n.x, -seg.n.z), 0]}
            receiveShadow
            onClick={onClick}
          >
            <meshStandardMaterial map={tex} roughness={0.35} />
          </mesh>
        )}
      </group>
      <mesh position={[g.box.x, 0.03, g.box.z]} rotation={[0, g.rotY, 0]}>
        <boxGeometry args={[g.boxLen, 0.07, T + 0.016]} />
        <meshStandardMaterial color={selected ? "#b4562f" : "#d9d2c5"} />
      </mesh>
    </>
  );
}

function WallLabel({ wall }: { wall: Wall }) {
  const t = useT();
  const { H } = useContext(Ctx);
  const k = Math.floor((wall.pts.length - 1) / 2);
  const x = (wall.pts[k].x + wall.pts[k + 1].x) / 200;
  const z = (wall.pts[k].z + wall.pts[k + 1].z) / 200;
  return (
    <Html position={[x, H + 0.25, z]} center zIndexRange={[5, 0]}>
      <div className="whitespace-nowrap rounded-full bg-graphite text-lime text-xs px-3 py-1 shadow-lg pointer-events-none">
        {t(wall.name)} · {(wallLength(wall) / 100).toFixed(2).replace(".", t.lang === "ro" ? "," : ".")} m
      </div>
    </Html>
  );
}

/* ---------------- floor ---------------- */

function Floor() {
  const { outline } = useContext(Ctx);
  const floorId = useRoom((s) => s.floor);
  const grout = useRoom((s) => s.grout);
  const select = useRoom((s) => s.select);
  const mats = useAllMaterials();
  const mat = mats.find((m) => m.id === floorId) ?? mats[0];
  const tex = useMemo(() => tileTexture(mat, grout), [mat, grout]);
  const geo = useMemo(() => {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x / 100, -p.z / 100)));
    return new THREE.ShapeGeometry(shape, 24);
  }, [outline]);
  return (
    <mesh
      geometry={geo}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        select(null);
      }}
    >
      <meshStandardMaterial map={tex} roughness={mat.kind === "parquet" ? 0.7 : 0.4} />
    </mesh>
  );
}

/* ---------------- items ---------------- */

const tmpPlane = new THREE.Plane();
const UP = new THREE.Vector3(0, 1, 0);

function Item({ item }: { item: Placed }) {
  const t = useT();
  const { segs, H, outline } = useContext(Ctx);
  const { selection, select, updateItem, setDragging } = useRoom();
  const selected = selection?.kind === "item" && selection.id === item.id;
  const info = getProduct(item.type);
  const ref = useRef<THREE.Group>(null);
  const grab = useRef<{ dx: number; dz: number } | null>(null);
  const hit = useMemo(() => new THREE.Vector3(), []);

  const planeY = item.mount === "ceiling" ? H : 0;
  const rotRad = (item.rot * Math.PI) / 180;
  const pos: [number, number, number] =
    item.mount === "ceiling" ? [item.x / 100, H, item.z / 100] : item.mount === "wall" ? [item.x / 100, item.y / 100, item.z / 100] : [item.x / 100, 0, item.z / 100];

  // wall items hide together with their wall
  useFrame(({ camera }) => {
    if (!ref.current || item.mount !== "wall") return;
    const n = { x: -Math.sin(rotRad), z: -Math.cos(rotRad) };
    ref.current.visible = !facesCamera(camera.position, item.x / 100, item.z / 100, n);
  });

  const down = (e: ThreeEvent<PointerEvent>) => {
    if (item.mount === "wall" && ref.current && !ref.current.visible) return;
    e.stopPropagation();
    select({ kind: "item", id: item.id });
    if (item.mount === "wall") grab.current = { dx: 0, dz: 0 };
    else {
      tmpPlane.set(UP, -planeY);
      if (!e.ray.intersectPlane(tmpPlane, hit)) return;
      grab.current = { dx: item.x / 100 - hit.x, dz: item.z / 100 - hit.z };
    }
    (e.target as unknown as Element).setPointerCapture?.(e.pointerId);
    setDragging(true);
  };

  const move = (e: ThreeEvent<PointerEvent>) => {
    if (!grab.current) return;
    e.stopPropagation();
    if (item.mount === "wall") {
      const w = hitWalls(e.ray, segs, H);
      if (!w) return;
      const half = info.h / 200;
      const y = Math.min(Math.max(w.p.y, half + 0.02), H - half - 0.02);
      updateItem(item.id, {
        x: Math.round((w.p.x - w.n.x * 0.005) * 1000) / 10,
        z: Math.round((w.p.z - w.n.z * 0.005) * 1000) / 10,
        y: Math.round(y * 100),
        rot: (Math.atan2(-w.n.x, -w.n.z) * 180) / Math.PI,
      });
      return;
    }
    tmpPlane.set(UP, -planeY);
    if (!e.ray.intersectPlane(tmpPlane, hit)) return;
    const x = Math.round((hit.x + grab.current.dx) * 100);
    const z = Math.round((hit.z + grab.current.dz) * 100);
    if (pointInPolygon({ x, z }, outline)) updateItem(item.id, { x, z });
  };

  const up = (e: ThreeEvent<PointerEvent>) => {
    if (!grab.current) return;
    grab.current = null;
    (e.target as unknown as Element).releasePointerCapture?.(e.pointerId);
    setDragging(false);
  };

  const labelY = item.mount === "ceiling" ? -info.h / 100 - 0.25 : item.mount === "wall" ? info.h / 200 + 0.2 : info.h / 100 + 0.3;

  return (
    <group
      ref={ref}
      position={pos}
      rotation={[0, rotRad, 0]}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerOver={() => (document.body.style.cursor = "grab")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <FurnitureModel type={item.type} color={item.color} />
      {selected && (
        <>
          {item.mount === "floor" && (
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[info.w / 100 + 0.1, info.d / 100 + 0.1]} />
              <meshBasicMaterial color="#b4562f" transparent opacity={0.28} depthWrite={false} />
            </mesh>
          )}
          {item.mount === "wall" && (
            <mesh position={[0, 0, 0.002]}>
              <planeGeometry args={[info.w / 100 + 0.08, info.h / 100 + 0.08]} />
              <meshBasicMaterial color="#b4562f" transparent opacity={0.25} depthWrite={false} />
            </mesh>
          )}
          {item.mount === "ceiling" && (
            <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[Math.max(info.w, info.d) / 200 + 0.06, 40]} />
              <meshBasicMaterial color="#b4562f" transparent opacity={0.35} depthWrite={false} side={2} />
            </mesh>
          )}
          <Html position={[0, labelY, item.mount === "wall" ? 0.1 : 0]} center zIndexRange={[5, 0]}>
            <div className="whitespace-nowrap rounded-full bg-brick text-white text-xs px-3 py-1 shadow-lg pointer-events-none">
              {t(info.name)} · {info.w}×{info.d}×{info.h} cm
              {item.mount === "wall" && t(" · la {h} cm de podea", { h: Math.round(item.y - info.h / 2) })}
            </div>
          </Html>
        </>
      )}
    </group>
  );
}

/* ---------------- room ---------------- */

function Room() {
  const dims = useRoom((s) => s.dims);
  const items = useRoom((s) => s.items);
  const selection = useRoom((s) => s.selection);
  const { outline, walls } = useMemo(() => buildRoom(dims), [dims]);
  const ccw = polygonArea(outline) > 0;
  const H = dims.height / 100;

  const segs = useMemo(() => {
    const n = outline.length;
    const convexAt = (i: number) => {
      const p = outline[(i - 1 + n) % n], q = outline[i], r = outline[(i + 1) % n];
      const cross = (q.x - p.x) * (r.z - q.z) - (q.z - p.z) * (r.x - q.x);
      return ccw ? cross > 0 : cross < 0;
    };
    const idx = (p: Pt) => outline.findIndex((o) => o.x === p.x && o.z === p.z);
    const list: Seg[] = [];
    for (const w of walls) {
      let u0 = 0;
      for (let i = 0; i < w.pts.length - 1; i++) {
        const a = w.pts[i], b = w.pts[i + 1];
        const extA = w.curved ? 0.02 : convexAt(idx(a)) ? T : 0;
        const extB = w.curved ? 0.02 : convexAt(idx(b)) ? T : 0;
        list.push({ a, b, wall: w, extA, extB, u0, n: outwardNormal(a, b, ccw) });
        u0 += Math.hypot(b.x - a.x, b.z - a.z) / 100;
      }
    }
    return list;
  }, [outline, walls, ccw]);

  const ctx = useMemo(() => ({ segs, H, outline }), [segs, H, outline]);
  const selWall = selection?.kind === "wall" ? walls.find((w) => w.id === selection.id) : undefined;

  return (
    <Ctx.Provider value={ctx}>
      <Floor />
      {segs.map((s, i) => (
        <WallSegment key={`${s.wall.id}-${i}`} seg={s} />
      ))}
      {selWall && <WallLabel wall={selWall} />}
      {items.map((it) => (
        <Item key={it.id} item={it} />
      ))}
    </Ctx.Provider>
  );
}

/** The light in the room follows the lever: the sun sets, then only the lamps you hung are left. */
function Daylight() {
  const scene = useThree((s) => s.scene);
  const items = useRoom((s) => s.items);
  const sun = useRef<THREE.DirectionalLight>(null);
  const sky = useRef<THREE.HemisphereLight>(null);

  useEffect(() => {
    const ramp = (stops: [number, string][], t: number) => {
      const i = Math.max(1, stops.findIndex(([at]) => t <= at));
      const [a, from] = stops[i - 1], [b, to] = stops[i];
      return new THREE.Color(from).lerp(new THREE.Color(to), (t - a) / (b - a));
    };
    const follow = () => {
      const t = light().get(), { lerp } = THREE.MathUtils, high = Math.min(1, Math.abs(t - 0.4) / 0.45);
      scene.background = ramp([[0, "#191816"], [0.38, "#6b4c54"], [0.5, "#c08a74"], [0.7, "#eacaaa"], [1, "#e9e2d6"]], t);
      sun.current!.color = ramp([[0, "#8ea6d8"], [0.22, "#b48a8c"], [0.42, "#ff8f4a"], [0.7, "#ffdcb0"], [1, "#ffffff"]], t);
      sun.current!.intensity = t < 0.25 ? lerp(0.25, 0.6, t / 0.25) : lerp(0.6, 1.5, Math.min(1, (t - 0.25) / 0.25));
      sun.current!.position.set(lerp(9, 4, high), lerp(3.5, 8, high), lerp(6, 5, high)); // low at sunset, long shadows
      sky.current!.color = ramp([[0, "#8c9ac0"], [0.4, "#d9b9b0"], [1, "#fff7ea"]], t);
      sky.current!.intensity = lerp(0.34, 0.95, t);
      const lamps = lerp(5, 1, Math.min(1, t / 0.6));
      scene.traverse((o) => {
        if (!(o instanceof THREE.PointLight)) return;
        o.userData.base ??= o.intensity;
        o.intensity = o.userData.base * lamps;
      });
    };
    follow();
    addEventListener("light", follow);
    return () => removeEventListener("light", follow);
  }, [scene, items]);

  return (
    <>
      <hemisphereLight ref={sky} args={["#fff7ea", "#b9a88f", 0.95]} />
      <directionalLight
        ref={sun}
        position={[4, 8, 5]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
    </>
  );
}

/** `active` is false while the photo tool is on screen: the room stops drawing, so it does not use the graphics card for nothing. */
export default function Scene({ active }: { active: boolean }) {
  const dragging = useRoom((s) => s.dragging);
  const dims = useRoom((s) => s.dims);
  const narrow = typeof window !== "undefined" && window.innerWidth < 640;
  const span = (Math.max(dims.width, dims.depth, 300) / 100) * (narrow ? 1.55 : 1);

  return (
    <Canvas
      shadows
      frameloop={active ? "always" : "never"}
      dpr={[1, 2]}
      camera={{ position: [span * 0.9, span * 1.1, span * 1.25], fov: 42 }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
    >
      <Room />
      <Daylight />
      <ContactShadows position={[0, -0.01, 0]} opacity={0.35} scale={22} blur={2.5} far={4} />
      <OrbitControls makeDefault enabled={!dragging} target={[0, 0.8, 0]} maxPolarAngle={Math.PI / 2.1} minDistance={1.5} maxDistance={20} enableDamping />
    </Canvas>
  );
}
