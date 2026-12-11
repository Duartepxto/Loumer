import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn } from "react-native-reanimated";
import { color } from "../theme/tokens";
import type { Sky } from "./WeatherIcon";
import { SkyBackdrop, type Phase } from "./SkyBackdrop";
import { GLASS_FS, SKY_FS, VS } from "./skyShaders";

/*
 * Céu da meteorologia desenhado com shaders (o mesmo da página de teste aprovada).
 * São dois passos por fotograma:
 *  1. o céu, numa textura pequena (256×512), porque as nuvens volumétricas pesam;
 *  2. o ecrã inteiro: estica o céu e põe por cima as estrelas e a lua nítidas e, se chover, o vidro com gotas.
 * Se o telemóvel não conseguir abrir o WebGL, mostra o céu desenhado antigo.
 */

const H = 620;
const SW = 256;
const SH = 512;

type Params = { sunH: number; sunX: number; cover: number; rain: number; wind: number };

/** Traduz o tempo (sol, nuvens, chuva) e a hora (fase e posição do sol) para os números do shader. */
export function skyParams(sky: Sky, phase: Phase, sun: number): Params {
  const night = phase === "night";
  // De dia o sol faz um arco: baixo de manhã (esquerda), alto ao meio-dia, baixo ao fim da tarde (direita).
  const sunH = night ? -0.4 : 0.045 + Math.sin(Math.PI * sun) * 0.5;
  const sunX = night ? 0.3 : -0.3 + sun * 0.6;
  const cover = sky === "sun" ? (night ? 0 : 0.12) : sky === "part" ? 0.4 : sky === "cloud" ? 0.95 : 1;
  const rain = sky === "rain" ? 1 : 0;
  const wind = sky === "rain" ? 0.01 : sky === "cloud" ? 0.007 : 0.006;
  return { sunH, sunX, cover, rain, wind };
}

function compile(gl: ExpoWebGLRenderingContext, fs: string) {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
  return p;
}

export function ShaderSky({ sky, phase, sun }: { sky: Sky; phase: Phase; sun: number }) {
  const [failed, setFailed] = useState(false);
  const params = useRef(skyParams(sky, phase, sun));
  params.current = skyParams(sky, phase, sun);
  const frame = useRef<number | null>(null);

  useEffect(() => () => { if (frame.current != null) cancelAnimationFrame(frame.current); }, []);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    try {
      gl.getExtension("EXT_shader_texture_lod");
      const pSky = compile(gl, SKY_FS);
      const pGlass = compile(gl, GLASS_FS);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const quad = (p: WebGLProgram) => {
        const l = gl.getAttribLocation(p, "p");
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      };
      // Textura do céu (com mipmaps, para o desfoque do vidro embaciado).
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SW, SH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

      const W = gl.drawingBufferWidth;
      const Hpx = gl.drawingBufferHeight;
      const aspect = W / Hpx;
      const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
      const t0 = Date.now();

      const draw = () => {
        const t = (Date.now() - t0) / 1000;
        const c = params.current;
        // 1) céu
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.viewport(0, 0, SW, SH);
        gl.useProgram(pSky);
        quad(pSky);
        gl.uniform2f(u(pSky, "uRes"), SW, SH);
        gl.uniform1f(u(pSky, "uAspect"), aspect);
        gl.uniform1f(u(pSky, "uTime"), t);
        gl.uniform1f(u(pSky, "uSunH"), c.sunH);
        gl.uniform1f(u(pSky, "uSunX"), c.sunX);
        gl.uniform1f(u(pSky, "uCover"), c.cover);
        gl.uniform1f(u(pSky, "uRain"), c.rain);
        gl.uniform1f(u(pSky, "uWind"), c.wind);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        // 2) ecrã: estrelas, lua e vidro
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, W, Hpx);
        gl.useProgram(pGlass);
        quad(pGlass);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(u(pGlass, "uSky"), 0);
        gl.uniform2f(u(pGlass, "uRes"), W, Hpx);
        gl.uniform2f(u(pGlass, "uSkyRes"), SW, SH);
        gl.uniform1f(u(pGlass, "uTime"), t);
        gl.uniform1f(u(pGlass, "uRain"), c.rain);
        // A lua está na mesma direção que no céu: (0.14, 0.48, 1) projetada para o ecrã.
        gl.uniform2f(u(pGlass, "uMoon"), 0.14 / (aspect * 1.2) + 0.5, 0.48 / 1.2 + 0.42);
        gl.uniform1f(u(pGlass, "uMoonVis"), c.sunH < 0 && c.cover < 0.5 ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.flush();
        gl.endFrameEXP?.();
        frame.current = requestAnimationFrame(draw);
      };
      draw();
    } catch (e) {
      console.warn("Céu em WebGL indisponível, a usar o céu desenhado:", e);
      setFailed(true);
    }
  };

  if (failed) return <SkyBackdrop sky={sky} phase={phase} sun={sun} />;
  return (
    <View pointerEvents="none" style={[styles.wrap, { height: H }]}>
      <Animated.View entering={FadeIn.duration(800)} style={StyleSheet.absoluteFill}>
        <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
      </Animated.View>
      {/* Desce sempre até ao fundo da app. */}
      <LinearGradient colors={["rgba(11,15,12,0)", color.bg]} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, top: 0, overflow: "hidden", backgroundColor: color.bg },
});
