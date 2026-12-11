import { type ReactNode } from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber/native";

/** Palco 3D no telemóvel (expo-gl por baixo). */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <Canvas
      gl={{ antialias: true }}
      camera={{ fov: 26, position: [0, 0.66, 3.9] }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 0.42, 0);
        // Filtro de cor neutro: o amarelo continua amarelo (o de defeito desbota).
        gl.toneMapping = THREE.NeutralToneMapping;
      }}
      style={{ flex: 1 }}
    >
      {children}
    </Canvas>
  );
}
