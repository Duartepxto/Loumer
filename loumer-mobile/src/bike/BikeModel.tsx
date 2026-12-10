import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { BikeConfig } from "../state/bike";
import { buildBike, tyreR, type P } from "./geometry";

type V3 = [number, number, number];
const v = (p: P, z = 0) => new THREE.Vector3(p[0], p[1], z);

/** Cores dos materiais que não se escolhem. */
const BLACK = "#1B1D1F";
const RUBBER = "#141516";
const SILVER = "#C3C8CC";
const GOLD = "#C9A44A";

function Paint({ color, rough = 0.32, metal = 0.25 }: { color: string; rough?: number; metal?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={metal} />;
}

/** Tubo que segue uma linha de pontos (curva suave quando tem mais de dois). */
function Pipe({ pts, r, color, rough, metal }: { pts: THREE.Vector3[]; r: number; color: string; rough?: number; metal?: number }) {
  const geo = useMemo(() => {
    const curve = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, "centripetal");
    return new THREE.TubeGeometry(curve, pts.length === 2 ? 2 : 40, r, 14, false);
    // Só refaz o tubo quando os pontos mudam mesmo (não a cada desenho).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pts.map((q) => q.toArray().join(",")).join(";"), r]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <Paint color={color} rough={rough} metal={metal} />
    </mesh>
  );
}

/** Cilindro de a até b, com tampas (para eixos, espigões, guiador). */
function Rod({ a, b, r, color, rough, metal }: { a: V3; b: V3; r: number; color: string; rough?: number; metal?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return { pos: A.add(B).multiplyScalar(0.5), quat: q, len: d.length() };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, 16]} />
      <Paint color={color} rough={rough} metal={metal} />
    </mesh>
  );
}

/** Roda: pneu, aro, raios, cubo e disco de travão. */
function WheelMesh({ at, R, rim, disc }: { at: P; R: number; rim: string; disc: number }) {
  const spokes = useMemo(() => {
    const out: [V3, V3][] = [];
    const n = 28;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const side = i % 2 ? 0.028 : -0.028;
      const t2 = t + (i % 2 ? 0.35 : -0.35);
      out.push([
        [Math.cos(t2) * 0.03, Math.sin(t2) * 0.03, side],
        [Math.cos(t) * (R - 0.072), Math.sin(t) * (R - 0.072), 0],
      ]);
    }
    return out;
  }, [R]);
  return (
    <group position={[at[0], at[1], 0]}>
      <mesh>
        <torusGeometry args={[R - 0.033, 0.033, 18, 72]} />
        <Paint color={RUBBER} rough={0.95} metal={0} />
      </mesh>
      <mesh>
        <torusGeometry args={[R - 0.07, 0.011, 10, 72]} />
        <Paint color={rim} rough={0.35} metal={0.5} />
      </mesh>
      {spokes.map(([a, b], i) => (
        <Rod key={i} a={a} b={b} r={0.0018} color={SILVER} metal={0.8} rough={0.3} />
      ))}
      <Rod a={[0, 0, -0.06]} b={[0, 0, 0.06]} r={0.02} color={BLACK} />
      {/* Disco de travão: um anel fino com cinco braços até ao cubo. */}
      <mesh position={[0, 0, 0.066]} scale={[1, 1, 0.22]}>
        <torusGeometry args={[disc - 0.014, 0.014, 6, 48]} />
        <Paint color={SILVER} metal={0.85} rough={0.3} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const t = (i / 5) * Math.PI * 2;
        return <Rod key={`d${i}`} a={[0, 0, 0.066]} b={[Math.cos(t) * (disc - 0.02), Math.sin(t) * (disc - 0.02), 0.066]} r={0.004} color={SILVER} metal={0.85} />;
      })}
    </group>
  );
}

/** Mola em espiral à volta do amortecedor. */
function Spring({ a, b, color, turns }: { a: P; b: P; color: string; turns: number }) {
  const geo = useMemo(() => {
    const A = v(a);
    const B = v(b);
    const axis = B.clone().sub(A);
    const len = axis.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), axis.clone().normalize());
    const pts: THREE.Vector3[] = [];
    const n = turns * 24;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const ang = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(t * len, Math.cos(ang) * 0.024, Math.sin(ang) * 0.024).applyQuaternion(q).add(A));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.0045, 8, false);
  }, [a, b, turns]);
  return (
    <mesh geometry={geo}>
      <Paint color={color} rough={0.3} metal={0.3} />
    </mesh>
  );
}

const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const z3 = (p: P, z = 0): V3 => [p[0], p[1], z];

/** Sombra suave debaixo da bike (textura feita aqui, sem ficheiros). */
function useShadowTexture() {
  return useMemo(() => {
    const s = 64;
    const data = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const dx = (x - s / 2) / (s / 2);
        const dy = (y - s / 2) / (s / 2);
        const d = Math.min(1, Math.hypot(dx, dy));
        const i = (y * s + x) * 4;
        data[i + 3] = Math.round(255 * Math.pow(1 - d, 1.8));
      }
    const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
    t.needsUpdate = true;
    return t;
  }, []);
}

export type Spin = { drag: number; dragging: boolean };

/** A bike inteira. Roda devagar sozinha; arrastar com o dedo roda-a à mão. */
export function BikeModel({ cfg, spin }: { cfg: BikeConfig; spin: MutableRefObject<Spin> }) {
  const b = useMemo(() => buildBike(cfg), [cfg]);
  const group = useRef<THREE.Group>(null);
  const pop = useRef(0);
  const last = useRef(cfg);
  const shadow = useShadowTexture();
  if (last.current !== cfg) {
    last.current = cfg;
    pop.current = 1;
  }
  useFrame((state, dt) => {
    const gr = group.current;
    if (!gr) return;
    const sway = spin.current.dragging ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.28;
    const target = -0.55 + spin.current.drag + sway;
    gr.rotation.y += (target - gr.rotation.y) * Math.min(1, dt * 4);
    // Ao mudar uma peça, a bike dá um pequeno "salto" para mostrar que mudou.
    pop.current = Math.max(0, pop.current - dt * 3);
    const k = 1 - Math.sin(pop.current * Math.PI) * 0.025;
    gr.scale.setScalar(k);
  });

  const { f, up, headBottom, frontAxle, rearAxle, ground, saddle, stemEnd, dh } = b;
  const cx = (frontAxle[0] + rearAxle[0]) / 2;
  const fc = cfg.frameColor;
  // Garfo: coroa em baixo do tubo de direção; no de dupla coroa os tubos sobem até cima.
  const crown: P = [headBottom[0] + up[0] * -0.015, headBottom[1] + up[1] * -0.015];
  const topCrown: P = [f.headTop[0] + up[0] * 0.035, f.headTop[1] + up[1] * 0.035];
  const stanchTop = cfg.fork === "dual" ? topCrown : crown;
  const lowerTop = lerpP(crown, frontAxle, cfg.fork === "dual" ? 0.5 : 0.45);
  const frontR = [0.023, 0.03, 0.02, 0.018];
  const coilTurns = dh ? 10 : 8;
  const [s0, s1] = f.shock;

  return (
    <group position={[0, 0, 0]}>
      <group ref={group}>
        <group position={[-cx, -ground, 0]}>
          {/* Rodas */}
          <WheelMesh at={rearAxle} R={tyreR(cfg.rear)} rim={cfg.rimColor} disc={dh ? 0.1 : 0.09} />
          <WheelMesh at={frontAxle} R={tyreR(cfg.front)} rim={cfg.rimColor} disc={dh ? 0.1 : 0.1} />

          {/* Quadro */}
          <Rod a={z3(headBottom)} b={z3(f.headTop)} r={0.031} color={fc} />
          {f.front.map((pts, i) => (
            <Pipe key={`f${i}`} pts={pts.map((p) => v(p))} r={frontR[i] ?? 0.018} color={fc} />
          ))}
          {[-0.058, 0.058].map((z) =>
            f.rear.map((pts, i) => (
              <Pipe key={`r${z}${i}`} pts={pts.map((p, j) => v(p, j === 0 && i === 0 ? z * 0.6 : z))} r={i === 0 ? 0.016 : 0.013} color={fc} />
            )),
          )}
          {[-0.04, 0.04].map((z) => f.links.map((pts, i) => <Pipe key={`l${z}${i}`} pts={pts.map((p) => v(p, z))} r={0.012} color={fc} />))}
          <Rod a={[0, 0, -0.05]} b={[0, 0, 0.05]} r={0.024} color={fc} />

          {/* Amortecedor */}
          {cfg.shock === "coil" ? (
            <>
              <Rod a={z3(s0)} b={z3(s1)} r={0.007} color={SILVER} metal={0.9} rough={0.2} />
              <Rod a={z3(s0)} b={z3(lerpP(s0, s1, 0.5))} r={0.015} color={BLACK} />
              <Spring a={lerpP(s0, s1, 0.12)} b={lerpP(s0, s1, 0.86)} color={cfg.springColor} turns={coilTurns} />
            </>
          ) : (
            <>
              <Rod a={z3(s0)} b={z3(s1)} r={0.008} color={SILVER} metal={0.9} rough={0.2} />
              <Rod a={z3(lerpP(s0, s1, 0.04))} b={z3(lerpP(s0, s1, 0.62))} r={0.023} color={BLACK} rough={0.45} />
              <Rod a={z3(lerpP(s0, s1, 0.08))} b={z3(lerpP(s0, s1, 0.5))} r={0.0235} color={cfg.springColor} rough={0.4} />
            </>
          )}

          {/* Garfo */}
          {[-0.062, 0.062].map((z) => (
            <group key={`k${z}`}>
              <Rod a={z3(stanchTop, z)} b={z3(lowerTop, z)} r={0.0175} color={GOLD} metal={0.75} rough={0.25} />
              <Rod a={z3(lerpP(lowerTop, crown, 0.06), z)} b={z3(frontAxle, z)} r={0.024} color={cfg.forkColor} rough={0.3} />
            </group>
          ))}
          <Pipe pts={[v(lerpP(lowerTop, frontAxle, 0.08), -0.062), v([lowerTop[0] + 0.035, lowerTop[1] - 0.01], 0), v(lerpP(lowerTop, frontAxle, 0.08), 0.062)]} r={0.012} color={cfg.forkColor} />
          <mesh position={z3(crown)} rotation={[0, 0, Math.atan2(up[1], up[0]) - Math.PI / 2]}>
            <boxGeometry args={[0.05, 0.03, 0.16]} />
            <Paint color={BLACK} />
          </mesh>
          {cfg.fork === "dual" && (
            <mesh position={z3(topCrown)} rotation={[0, 0, Math.atan2(up[1], up[0]) - Math.PI / 2]}>
              <boxGeometry args={[0.05, 0.025, 0.16]} />
              <Paint color={BLACK} />
            </mesh>
          )}

          {/* Avanço, guiador e punhos */}
          <Rod a={z3(cfg.fork === "dual" ? topCrown : [f.headTop[0] + up[0] * 0.03, f.headTop[1] + up[1] * 0.03])} b={z3(stemEnd)} r={0.017} color={BLACK} />
          <Pipe pts={[v([stemEnd[0] - 0.02, stemEnd[1] + 0.025], -0.39), v(stemEnd, 0), v([stemEnd[0] - 0.02, stemEnd[1] + 0.025], 0.39)]} r={0.011} color={BLACK} rough={0.4} metal={0.4} />
          {[-1, 1].map((s) => (
            <Rod key={`g${s}`} a={[stemEnd[0] - 0.017, stemEnd[1] + 0.021, s * 0.3]} b={[stemEnd[0] - 0.02, stemEnd[1] + 0.025, s * 0.39]} r={0.017} color={RUBBER} rough={0.9} metal={0} />
          ))}

          {/* Espigão e selim */}
          <Rod a={z3(f.seatTop)} b={z3(saddle)} r={0.0155} color={BLACK} metal={0.4} />
          <mesh position={[saddle[0] - 0.01, saddle[1] + 0.02, 0]} rotation={[0, 0, Math.PI / 2 - 0.06]} scale={[0.42, 1, 1.15]}>
            <capsuleGeometry args={[0.04, 0.17, 6, 16]} />
            <Paint color={BLACK} rough={0.7} metal={0} />
          </mesh>

          {/* Transmissão */}
          <mesh position={[0, 0, 0.065]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.005, 36]} />
            <Paint color={BLACK} metal={0.6} rough={0.35} />
          </mesh>
          <mesh position={[rearAxle[0], rearAxle[1], 0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.035, 0.03, 36]} />
            <Paint color={SILVER} metal={0.8} rough={0.3} />
          </mesh>
          <Rod a={[0, 0.05, 0.065]} b={[rearAxle[0], rearAxle[1] + 0.05, 0.065]} r={0.004} color={"#6D7277"} metal={0.8} />
          <Rod a={[0, -0.05, 0.065]} b={[rearAxle[0] + 0.02, rearAxle[1] - 0.07, 0.065]} r={0.004} color={"#6D7277"} metal={0.8} />
          <mesh position={[rearAxle[0] + 0.01, rearAxle[1] - 0.08, 0.07]}>
            <boxGeometry args={[0.035, 0.07, 0.018]} />
            <Paint color={BLACK} />
          </mesh>
          {[1, -1].map((s) => (
            <group key={`c${s}`}>
              <Rod a={[0, 0, s * 0.075]} b={[s * 0.1, -s * 0.12, s * 0.085]} r={0.011} color={BLACK} metal={0.5} />
              <mesh position={[s * 0.1, -s * 0.12, s * 0.11]}>
                <boxGeometry args={[0.09, 0.012, 0.09]} />
                <Paint color={BLACK} rough={0.6} />
              </mesh>
            </group>
          ))}

          {/* Sombra no chão */}
          <mesh position={[cx, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 0.42, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={shadow} transparent opacity={0.55} color="#000000" depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
