"use client";

// Simple procedural furniture so the demo works with zero 3D assets.
// For the real product, swap each model for a .glb via drei's useGLTF.
// Units: metres. Floor items: origin = centre of footprint on the floor, front faces +z.
// Ceiling items: origin = attachment point, hang down. Wall items: origin = centre of back face, front +z.

import { RoundedBox } from "@react-three/drei";
import type { FurnitureType } from "@/lib/catalog";

type V3 = [number, number, number];

function B({ s, p, c, r = 0.55, m = 0 }: { s: V3; p: V3; c: string; r?: number; m?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={r} metalness={m} />
    </mesh>
  );
}

/** Upholstery: a box with soft edges. */
function Soft({ s, p, c, e = 0.05, rot }: { s: V3; p: V3; c: string; e?: number; rot?: V3 }) {
  return (
    <RoundedBox args={s} radius={Math.min(e, Math.min(...s) / 2 - 0.001)} smoothness={4} position={p} rotation={rot} castShadow receiveShadow>
      <meshStandardMaterial color={c} roughness={0.95} />
    </RoundedBox>
  );
}

function Bookshelf({ c }: { c: string }) {
  const W = 0.9, D = 0.32, H = 1.8, t = 0.025;
  const books = ["#b5653a", "#2f4a5a", "#e2b74f", "#5f6f52", "#f2ece1", "#7d4b3a", "#a9bccb"];
  return (
    <group>
      <B s={[t, H, D]} p={[-W / 2 + t / 2, H / 2, 0]} c={c} />
      <B s={[t, H, D]} p={[W / 2 - t / 2, H / 2, 0]} c={c} />
      <B s={[W, t, D]} p={[0, H - t / 2, 0]} c={c} />
      <B s={[W - 2 * t, H, 0.01]} p={[0, H / 2, -D / 2 + 0.005]} c={c} r={0.8} />
      {[0, 1, 2].map((i) => {
        const y = 0.06 + i * 0.58;
        return (
          <group key={i}>
            <B s={[W - 2 * t, t, D]} p={[0, y, 0]} c={c} />
            {Array.from({ length: 11 }).map((_, b) => {
              const h = 0.22 + ((b * 7 + i * 3) % 5) * 0.03;
              return (
                <B
                  key={b}
                  s={[0.05, h, D * 0.75]}
                  p={[-W / 2 + 0.07 + b * 0.068, y + t / 2 + h / 2, 0.01]}
                  c={books[(b + i * 2) % books.length]}
                  r={0.7}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

function Sofa({ c }: { c: string }) {
  const W = 2.2, D = 0.92;
  return (
    <group>
      {[[-1, -0.36], [1, -0.36], [-1, 0.36], [1, 0.36]].map(([x, z], i) => (
        <B key={i} s={[0.05, 0.12, 0.05]} p={[x, 0.06, z]} c="#7a5a3e" />
      ))}
      <Soft s={[W - 0.04, 0.2, D - 0.04]} p={[0, 0.21, 0]} c={c} e={0.04} />
      <Soft s={[W, 0.62, 0.2]} p={[0, 0.5, -D / 2 + 0.1]} c={c} e={0.08} />
      {[-1, 1].map((k) => (
        <Soft key={k} s={[0.19, 0.46, D]} p={[k * (W / 2 - 0.095), 0.35, 0]} c={c} e={0.08} />
      ))}
      {[-1, 0, 1].map((k) => (
        <group key={k}>
          <Soft s={[0.6, 0.17, 0.68]} p={[k * 0.605, 0.38, 0.1]} c={c} e={0.06} />
          <Soft s={[0.58, 0.38, 0.17]} p={[k * 0.605, 0.62, -0.21]} c={c} e={0.07} rot={[-0.16, 0, 0]} />
        </group>
      ))}
      <Soft s={[0.44, 0.44, 0.13]} p={[-0.72, 0.64, -0.05]} c="#f2ece1" e={0.06} rot={[-0.3, 0.2, 0.1]} />
      <Soft s={[0.44, 0.44, 0.13]} p={[0.74, 0.64, -0.05]} c="#e2b74f" e={0.06} rot={[-0.3, -0.2, -0.08]} />
    </group>
  );
}

function Armchair({ c }: { c: string }) {
  return (
    <group>
      {[[-0.31, -0.31], [0.31, -0.31], [-0.31, 0.31], [0.31, 0.31]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.09, z]} castShadow>
          <cylinderGeometry args={[0.022, 0.014, 0.18, 12]} />
          <meshStandardMaterial color="#7a5a3e" roughness={0.6} />
        </mesh>
      ))}
      <Soft s={[0.8, 0.18, 0.8]} p={[0, 0.27, 0]} c={c} e={0.07} />
      <Soft s={[0.8, 0.6, 0.18]} p={[0, 0.56, -0.31]} c={c} e={0.085} rot={[-0.08, 0, 0]} />
      {[-1, 1].map((k) => (
        <Soft key={k} s={[0.15, 0.34, 0.76]} p={[k * 0.335, 0.44, 0.02]} c={c} e={0.07} />
      ))}
      <Soft s={[0.52, 0.16, 0.6]} p={[0, 0.42, 0.06]} c={c} e={0.07} />
    </group>
  );
}

function Bed({ c }: { c: string }) {
  const W = 1.66, D = 2.1;
  return (
    <group>
      <B s={[W, 0.3, D]} p={[0, 0.15, 0]} c="#7a5a3e" />
      <B s={[W - 0.06, 0.22, D - 0.08]} p={[0, 0.41, 0.02]} c="#f7f4ee" r={0.95} />
      <B s={[W - 0.04, 0.06, D * 0.62]} p={[0, 0.54, D * 0.18]} c={c} r={0.95} />
      <B s={[W, 1.0, 0.08]} p={[0, 0.5, -D / 2 + 0.04]} c={c} r={0.9} />
      <B s={[0.6, 0.14, 0.35]} p={[-0.38, 0.6, -D / 2 + 0.32]} c="#ffffff" r={0.95} />
      <B s={[0.6, 0.14, 0.35]} p={[0.38, 0.6, -D / 2 + 0.32]} c="#ffffff" r={0.95} />
    </group>
  );
}

function Nightstand({ c }: { c: string }) {
  return (
    <group>
      <B s={[0.45, 0.5, 0.4]} p={[0, 0.27, 0]} c={c} />
      <B s={[0.41, 0.005, 0.01]} p={[0, 0.3, 0.2]} c="#2f2a25" />
      <B s={[0.08, 0.02, 0.02]} p={[0, 0.38, 0.21]} c="#c9a227" m={0.8} r={0.3} />
    </group>
  );
}

function Table({ c }: { c: string }) {
  return (
    <group>
      <B s={[1.6, 0.04, 0.9]} p={[0, 0.73, 0]} c={c} />
      {[[-0.72, -0.38], [0.72, -0.38], [-0.72, 0.38], [0.72, 0.38]].map(([x, z], i) => (
        <B key={i} s={[0.05, 0.71, 0.05]} p={[x, 0.355, z]} c={c} />
      ))}
    </group>
  );
}

function CoffeeTable({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.4, 0.39, 0.035, 48]} />
        <meshStandardMaterial color={c} roughness={0.45} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.26, 0.175, Math.cos(a) * 0.26]} castShadow>
            <cylinderGeometry args={[0.022, 0.015, 0.35, 12]} />
            <meshStandardMaterial color={c} roughness={0.5} />
          </mesh>
        );
      })}
      <B s={[0.24, 0.025, 0.17]} p={[-0.08, 0.391, 0.05]} c="#2f4a5a" r={0.8} />
      <B s={[0.2, 0.022, 0.15]} p={[-0.07, 0.414, 0.05]} c="#f2ece1" r={0.8} />
      <mesh position={[0.17, 0.425, -0.08]} castShadow>
        <cylinderGeometry args={[0.04, 0.032, 0.09, 24]} />
        <meshStandardMaterial color="#e9e2d6" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Lamp({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.03, 32]} />
        <meshStandardMaterial color={c} metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 1.45, 12]} />
        <meshStandardMaterial color={c} metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 0.28, 32, 1, true]} />
        <meshStandardMaterial color="#f1e6cf" emissive="#ffd9a0" emissiveIntensity={0.5} side={2} />
      </mesh>
      <pointLight position={[0, 1.45, 0]} intensity={0.6} distance={4.5} color="#ffd9a0" />
    </group>
  );
}

function Plant({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.13, 0.36, 32]} />
        <meshStandardMaterial color={c} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.355, 0]}>
        <cylinderGeometry args={[0.165, 0.165, 0.02, 32]} />
        <meshStandardMaterial color="#3a2a1e" roughness={1} />
      </mesh>
      {Array.from({ length: 13 }).map((_, i) => {
        // long leaves in a spiral, the inner ones stand up, the outer ones lean out
        const lean = 0.12 + (i / 12) * 0.75, L = 0.42 - (i / 12) * 0.1;
        return (
          <group key={i} position={[0, 0.36 + (12 - i) * 0.012, 0]} rotation={[0, i * 2.4, 0]}>
            <group rotation={[lean, 0, 0]}>
              <mesh position={[0, L, 0]} scale={[0.09, L, 0.016]} castShadow>
                <sphereGeometry args={[1, 16, 12]} />
                <meshStandardMaterial color={["#55734a", "#6b8a58", "#4a6642"][i % 3]} roughness={0.6} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

function Rug({ c }: { c: string }) {
  return (
    <group>
      <B s={[2, 0.012, 1.4]} p={[0, 0.006, 0]} c={c} r={1} />
      <B s={[1.8, 0.013, 1.2]} p={[0, 0.007, 0]} c="#f2ece1" r={1} />
      <B s={[1.7, 0.014, 1.1]} p={[0, 0.008, 0]} c={c} r={1} />
    </group>
  );
}


/* ---------- bath & kitchen (floor) ---------- */

function Bathtub({ c }: { c: string }) {
  return (
    <group>
      <B s={[1.7, 0.58, 0.75]} p={[0, 0.29, 0]} c={c} r={0.25} />
      <B s={[1.56, 0.04, 0.61]} p={[0, 0.565, 0]} c="#dfe9ee" r={0.1} />
      <mesh position={[-0.72, 0.72, -0.3]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.3, 12]} />
        <meshStandardMaterial color="#c8c8c8" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
}

function Vanity({ c }: { c: string }) {
  return (
    <group>
      <B s={[0.8, 0.5, 0.46]} p={[0, 0.45, 0]} c={c} />
      <B s={[0.82, 0.12, 0.48]} p={[0, 0.76, 0]} c="#f7f6f3" r={0.2} />
      <B s={[0.55, 0.02, 0.3]} p={[0, 0.825, 0.02]} c="#dfe9ee" r={0.1} />
      <B s={[0.03, 0.16, 0.03]} p={[0, 0.9, -0.17]} c="#c8c8c8" m={0.9} r={0.2} />
      <B s={[0.76, 0.005, 0.01]} p={[0, 0.45, 0.235]} c="#2f2a25" />
    </group>
  );
}

function Kitchen({ c }: { c: string }) {
  return (
    <group>
      <B s={[2.4, 0.1, 0.56]} p={[0, 0.05, 0.02]} c="#2f2a25" />
      <B s={[2.4, 0.76, 0.58]} p={[0, 0.48, 0]} c={c} />
      {[0, 1, 2, 3].map((i) => (
        <B key={i} s={[0.005, 0.7, 0.01]} p={[-0.6 + i * 0.6 - 0.3 + 0.3, 0.48, 0.295]} c="#000000" r={1} />
      ))}
      <B s={[2.42, 0.04, 0.62]} p={[0, 0.88, 0]} c="#e9e4dc" r={0.3} />
      <B s={[0.5, 0.02, 0.4]} p={[0.5, 0.9, 0.02]} c="#c8c8c8" m={0.8} r={0.25} />
      <B s={[0.58, 0.015, 0.5]} p={[-0.6, 0.905, 0.02]} c="#111111" r={0.2} />
    </group>
  );
}

/* ---------- ceiling: origin = attachment point, hangs down (-y) ---------- */

function PendantRattan({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, -0.075, 0]} castShadow>
        <cylinderGeometry args={[0.225, 0.225, 0.15, 40, 1, true]} />
        <meshStandardMaterial color={c} roughness={0.95} side={2} />
      </mesh>
      <mesh position={[0, -0.005, 0]}>
        <cylinderGeometry args={[0.225, 0.225, 0.01, 40]} />
        <meshStandardMaterial color="#f2f0ea" />
      </mesh>
      <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial color="#fff7e0" emissive="#ffe3b0" emissiveIntensity={0.9} side={2} />
      </mesh>
      <pointLight position={[0, -0.3, 0]} intensity={1.2} distance={4.5} color="#ffdcaa" />
    </group>
  );
}

function PendantGlobe({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, -0.01, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.02, 20]} />
        <meshStandardMaterial color={c} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.7, 6]} />
        <meshStandardMaterial color="#1f1e1c" />
      </mesh>
      <mesh position={[0, -0.75, 0]} castShadow>
        <sphereGeometry args={[0.15, 32, 24]} />
        <meshStandardMaterial color="#fff6e6" emissive="#ffd9a0" emissiveIntensity={0.85} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 0.05, 20]} />
        <meshStandardMaterial color={c} metalness={0.7} roughness={0.3} />
      </mesh>
      <pointLight position={[0, -0.8, 0]} intensity={1.9} distance={6.5} color="#ffd9a0" />
    </group>
  );
}

function CeilingSpot({ c }: { c: string }) {
  return (
    <group>
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.05, 0.045, 0.08, 24]} />
        <meshStandardMaterial color={c} metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.081, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.035, 20]} />
        <meshStandardMaterial color="#fffbe8" emissive="#fff1c8" emissiveIntensity={1.2} side={2} />
      </mesh>
      <pointLight position={[0, -0.15, 0]} intensity={0.9} distance={3} color="#fff1d6" />
    </group>
  );
}

/* ---------- wall: origin = centre of the back face, extends +z, centred on y ---------- */

function Frame({ c }: { c: string }) {
  return (
    <group>
      <B s={[0.6, 0.8, 0.03]} p={[0, 0, 0.015]} c={c} />
      <B s={[0.52, 0.72, 0.01]} p={[0, 0, 0.031]} c="#f2ece1" r={0.9} />
      <mesh position={[0, 0.05, 0.037]}>
        <circleGeometry args={[0.13, 40]} />
        <meshStandardMaterial color="#b4562f" />
      </mesh>
      <B s={[0.36, 0.08, 0.002]} p={[0, -0.18, 0.037]} c="#6e7656" r={0.9} />
    </group>
  );
}

function Mirror({ c }: { c: string }) {
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.35, 0.03, 64]} />
        <meshStandardMaterial color={c} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.032, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.005, 64]} />
        <meshStandardMaterial color="#cfdde4" metalness={0.25} roughness={0.08} emissive="#9fb3bf" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function Tv({ c }: { c: string }) {
  return (
    <group>
      <B s={[1.23, 0.71, 0.04]} p={[0, 0, 0.03]} c={c} r={0.3} />
      <B s={[1.19, 0.67, 0.005]} p={[0, 0, 0.051]} c="#0b1a26" r={0.08} m={0.2} />
    </group>
  );
}

function WallShelf({ c }: { c: string }) {
  return (
    <group>
      <B s={[0.8, 0.04, 0.2]} p={[0, 0, 0.1]} c={c} />
      <B s={[0.05, 0.18, 0.12]} p={[-0.25, 0.11, 0.09]} c="#b4562f" />
      <B s={[0.04, 0.2, 0.12]} p={[-0.2, 0.12, 0.09]} c="#2f4a5a" />
      <B s={[0.05, 0.16, 0.12]} p={[-0.15, 0.1, 0.09]} c="#f2ece1" />
      <mesh position={[0.22, 0.09, 0.1]} castShadow>
        <cylinderGeometry args={[0.05, 0.04, 0.14, 20]} />
        <meshStandardMaterial color="#6e7656" />
      </mesh>
    </group>
  );
}

function Sconce({ c }: { c: string }) {
  return (
    <group>
      <B s={[0.1, 0.14, 0.02]} p={[0, -0.04, 0.01]} c={c} m={0.6} r={0.35} />
      <B s={[0.02, 0.02, 0.12]} p={[0, -0.02, 0.07]} c={c} m={0.6} r={0.35} />
      <mesh position={[0, 0.03, 0.13]} castShadow>
        <cylinderGeometry args={[0.05, 0.075, 0.12, 24, 1, true]} />
        <meshStandardMaterial color="#f1e6cf" emissive="#ffd9a0" emissiveIntensity={0.6} side={2} />
      </mesh>
      <pointLight position={[0, 0.02, 0.22]} intensity={0.16} distance={2.6} color="#ffd9a0" />
    </group>
  );
}

export function FurnitureModel({ type, color }: { type: FurnitureType; color: string }) {
  switch (type) {
    case "bookshelf": return <Bookshelf c={color} />;
    case "sofa": return <Sofa c={color} />;
    case "armchair": return <Armchair c={color} />;
    case "bed": return <Bed c={color} />;
    case "nightstand": return <Nightstand c={color} />;
    case "table": return <Table c={color} />;
    case "coffee-table": return <CoffeeTable c={color} />;
    case "lamp": return <Lamp c={color} />;
    case "plant": return <Plant c={color} />;
    case "rug": return <Rug c={color} />;
    case "bathtub": return <Bathtub c={color} />;
    case "vanity": return <Vanity c={color} />;
    case "kitchen": return <Kitchen c={color} />;
    case "pendant-rattan": return <PendantRattan c={color} />;
    case "pendant-globe": return <PendantGlobe c={color} />;
    case "ceiling-spot": return <CeilingSpot c={color} />;
    case "frame": return <Frame c={color} />;
    case "mirror": return <Mirror c={color} />;
    case "tv": return <Tv c={color} />;
    case "wall-shelf": return <WallShelf c={color} />;
    case "sconce": return <Sconce c={color} />;
  }
}
