import { type ReactNode } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";

/** Palco 3D na web (um canvas WebGL normal). */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 26, position: [0, 0.66, 3.9] }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0.42, 0);
        // Filtro de cor neutro: o amarelo continua amarelo (o de defeito desbota).
        gl.toneMapping = THREE.NeutralToneMapping;
      }}
      style={{ width: "100%", height: "100%" }}
    >
      {children}
    </Canvas>
  );
}
