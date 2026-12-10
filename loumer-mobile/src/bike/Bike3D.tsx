import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import type { BikeConfig } from "../state/bike";
import { BikeModel, type Spin } from "./BikeModel";
import { Stage } from "./Stage";

/** Luz de estúdio "à volta": dá reflexos à tinta e ao metal, sem ficheiros de imagem. */
function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  return null;
}

/**
 * A bike em 3D, com luz de estúdio.
 * Arrasta para os lados para a rodar; quando largas, volta a baloiçar devagar.
 */
export function Bike3D({ cfg, style }: { cfg: BikeConfig; style?: StyleProp<ViewStyle> }) {
  const spin = useRef<Spin>({ drag: 0, dragging: false });
  const pan = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onBegin(() => {
      spin.current.dragging = true;
    })
    .onChange((e) => {
      spin.current.drag += e.changeX * 0.012;
    })
    .onFinalize(() => {
      spin.current.dragging = false;
    });
  return (
    <GestureDetector gesture={pan}>
      <View style={style} accessibilityLabel={`Modelo 3D da bike ${cfg.name}. Arrasta para rodar.`}>
        <Stage>
          <Studio />
          <ambientLight intensity={0.35} />
          <hemisphereLight args={["#E4ECE6", "#0B0F0C", 0.9]} />
          <directionalLight position={[2.5, 3, 2.5]} intensity={2.4} />
          <directionalLight position={[-3, 1.5, -2]} intensity={1.4} color="#A9C6FF" />
          <directionalLight position={[0, 2, -3]} intensity={0.8} color="#F2D13A" />
          <BikeModel cfg={cfg} spin={spin} />
        </Stage>
      </View>
    </GestureDetector>
  );
}
