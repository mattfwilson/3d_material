import { useFrame } from '@react-three/fiber'
import { useRef, useMemo, useEffect } from 'react'
import * as THREE from 'three'

export interface PhysicsProps {
  frequency: number
  amplitude: number
  flutterSpeed: number
  turbulenceIntensity: number
  windSpeed: number
}

interface ClothMeshProps {
  geometryRef: React.RefObject<THREE.BufferGeometry>
  width: number
  height: number
  meshResolution: number
  physics: PhysicsProps   // replaces frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed
  windDirection: number  // degrees — converted to radians internally
  creaseDepth: number
  // Phase 3 material props
  color: string          // CSS hsl() string e.g. "hsl(0, 0%, 75%)"
  roughness: number      // 0.0-1.0
  sheen: number          // 0.0-1.0
  normalMap: THREE.Texture | null  // DataTexture from useWeaveTexture
  weaveDepth: number     // normalScale multiplier
  thickness: number      // MeshPhysicalMaterial thickness (subsurface depth)
}

// ---------------------------------------------------------------------------
// GLSL constants — exported for shader inspection tests
// ---------------------------------------------------------------------------

// Source: gist.github.com/patriciogonzalezvivo/670c22f3966e662d2f83 — public domain
// 3D simplex noise: snoise(vec3 v) -> float in [-1, 1]
export const SIMPLEX_NOISE_GLSL = /* glsl */`
vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 =   v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0*C.xxx;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0*x_);
  vec4 x = x_*ns.x + ns.yyyy;
  vec4 y = y_*ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`

// 4-octave fractal Brownian motion — lacunarity=2, gain=0.5
export const FBM_GLSL = /* glsl */`
float fbm(vec3 p) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;
  for (int i = 0; i < 4; i++) {
    value += amplitude * snoise(p * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}
`

// Uniform declarations prepended to the vertex shader
export const CLOTH_UNIFORMS_GLSL = /* glsl */`
uniform float uTime;
uniform float uFlutterSpeed;
uniform float uWindSpeed;
uniform float uTurbulenceIntensity;
uniform float uFrequency;
uniform float uAmplitude;
uniform vec2 uWindDir;
uniform float uCreaseDepth;
uniform float uHalfWidth;
uniform float uSeed;
`

// Displacement code that replaces #include <project_vertex>
// NOTE: modify `transformed` BEFORE calling #include <project_vertex>, which sets gl_Position
export const CLOTH_DISPLACEMENT_GLSL = /* glsl */`
// Sine wave
float t = uTime * uFlutterSpeed;
float windProj = position.x * uWindDir.x + position.y * uWindDir.y;
float sineDisp = sin(windProj * uFrequency + t) * uAmplitude;

// Crease: cosine falloff from center
float distFromCenter = abs(position.x) / uHalfWidth;
float creaseProfile = cos(distFromCenter * 3.14159265 * 0.5);
float creaseDisp = creaseProfile * uCreaseDepth;

// Turbulence: 4-octave fBM on (x, y, time*windSpeed + seed)
vec3 noiseCoord = vec3(
  position.x * 0.8,
  position.y * 0.8,
  uTime * uWindSpeed + uSeed
);
float noiseDisp = fbm(noiseCoord) * uTurbulenceIntensity * 0.3;

// Additive displacement: Z = sine + crease + noise
transformed.z = sineDisp + creaseDisp + noiseDisp;

#include <project_vertex>
`

// Fragment shader replacement for #include <normal_fragment_begin>
// Computes per-pixel normals from screen-space derivatives of vViewPosition so
// lighting responds to the displaced surface without CPU normal updates.
// Declares: normal, nonPerturbedNormal, tbn (when USE_NORMALMAP_TANGENTSPACE),
// tbn2 (when USE_CLEARCOAT_NORMALMAP). geometryNormal is declared by lights_fragment_begin.
export const DERIVATIVE_NORMAL_GLSL = /* glsl */`
float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
vec3 fdx = dFdx( vViewPosition );
vec3 fdy = dFdy( vViewPosition );
vec3 normal = normalize( cross( fdx, fdy ) );
#ifdef DOUBLE_SIDED
  normal *= faceDirection;
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
  #ifdef USE_TANGENT
    mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
  #else
    mat3 tbn = getTangentFrame( - vViewPosition, normal,
      #if defined( USE_NORMALMAP )
        vNormalMapUv
      #elif defined( USE_CLEARCOAT_NORMALMAP )
        vClearcoatNormalMapUv
      #else
        vUv
      #endif
    );
  #endif
  #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
  #endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
  #ifdef USE_TANGENT
    mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
  #else
    mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
  #endif
  #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
    tbn2[0] *= faceDirection;
    tbn2[1] *= faceDirection;
  #endif
#endif
vec3 nonPerturbedNormal = normal;
`

// ---------------------------------------------------------------------------
// ClothMesh component
// ---------------------------------------------------------------------------

export function ClothMesh({
  geometryRef,
  width,
  height,
  meshResolution,
  physics,
  windDirection,
  creaseDepth,
  color,
  roughness,
  sheen,
  normalMap,
  weaveDepth,
  thickness,
}: ClothMeshProps) {
  const { frequency, amplitude, flutterSpeed, turbulenceIntensity, windSpeed } = physics
  // Ref to capture shader.uniforms from onBeforeCompile for per-frame updates
  const shaderUniformsRef = useRef<Record<string, { value: unknown }> | null>(null)

  // Prop refs — R3F performance pattern: useFrame reads refs, not reactive props
  const turbulenceIntensityRef = useRef(turbulenceIntensity)
  const windSpeedRef = useRef(windSpeed)
  const frequencyRef = useRef(frequency)
  const amplitudeRef = useRef(amplitude)
  const flutterSpeedRef = useRef(flutterSpeed)
  const windDirectionRef = useRef(windDirection)
  const creaseDepthRef = useRef(creaseDepth)
  const widthRef = useRef(width)

  useEffect(() => { turbulenceIntensityRef.current = turbulenceIntensity }, [turbulenceIntensity])
  useEffect(() => { windSpeedRef.current = windSpeed }, [windSpeed])
  useEffect(() => { frequencyRef.current = frequency }, [frequency])
  useEffect(() => { amplitudeRef.current = amplitude }, [amplitude])
  useEffect(() => { flutterSpeedRef.current = flutterSpeed }, [flutterSpeed])
  useEffect(() => { windDirectionRef.current = windDirection }, [windDirection])
  useEffect(() => { creaseDepthRef.current = creaseDepth }, [creaseDepth])
  useEffect(() => { widthRef.current = width }, [width])

  // Create material imperatively with useMemo — empty deps to prevent shader recompile stall
  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness: 0,
      sheen,
      sheenColor: new THREE.Color('#ffffff'),
      sheenRoughness: 0.3,
      normalMap: normalMap ?? undefined,
      normalScale: new THREE.Vector2(weaveDepth, weaveDepth),
      side: THREE.DoubleSide,
      flatShading: false,  // normals computed explicitly via DERIVATIVE_NORMAL_GLSL in fragment shader
    })

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 }
      shader.uniforms.uFlutterSpeed = { value: flutterSpeed }
      shader.uniforms.uWindSpeed = { value: windSpeed }
      shader.uniforms.uTurbulenceIntensity = { value: turbulenceIntensity }
      shader.uniforms.uFrequency = { value: frequency }
      shader.uniforms.uAmplitude = { value: amplitude }
      shader.uniforms.uWindDir = { value: new THREE.Vector2(
        Math.cos(windDirection * Math.PI / 180),
        Math.sin(windDirection * Math.PI / 180)
      ) }
      shader.uniforms.uCreaseDepth = { value: creaseDepth }
      shader.uniforms.uHalfWidth = { value: width / 2 }
      shader.uniforms.uSeed = { value: Math.random() * 100.0 }

      // Capture ref so useFrame can update each tick
      shaderUniformsRef.current = shader.uniforms

      // Inject vertex shader: noise + fbm + uniforms prepended, displacement replaces project_vertex
      shader.vertexShader = SIMPLEX_NOISE_GLSL + FBM_GLSL + CLOTH_UNIFORMS_GLSL +
        shader.vertexShader.replace('#include <project_vertex>', CLOTH_DISPLACEMENT_GLSL)

      // Inject fragment shader: derivative normals replace normal_fragment_begin
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        DERIVATIVE_NORMAL_GLSL
      )
    }

    return mat
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Empty deps — uniforms updated via ref, not remount (Pitfall 1)

  // Update material properties reactively for non-uniform material props
  useEffect(() => {
    material.color.set(color)
  }, [material, color])

  useEffect(() => {
    material.roughness = roughness
  }, [material, roughness])

  useEffect(() => {
    material.sheen = sheen
  }, [material, sheen])

  useEffect(() => {
    material.normalMap = normalMap ?? null
    material.normalScale.set(weaveDepth, weaveDepth)
    material.needsUpdate = true
  }, [material, normalMap, weaveDepth])

  useEffect(() => {
    material.thickness = thickness
  }, [material, thickness])

  // Per-frame uniform updates — CPU loop replaced by uniform writes only
  useFrame(({ clock }) => {
    const u = shaderUniformsRef.current
    if (!u) return

    u.uTime.value = clock.elapsedTime
    u.uFlutterSpeed.value = flutterSpeedRef.current
    u.uWindSpeed.value = windSpeedRef.current
    u.uTurbulenceIntensity.value = turbulenceIntensityRef.current
    u.uFrequency.value = frequencyRef.current
    u.uAmplitude.value = amplitudeRef.current
    u.uCreaseDepth.value = creaseDepthRef.current
    u.uHalfWidth.value = widthRef.current / 2

    const windAngleRad = windDirectionRef.current * Math.PI / 180
    ;(u.uWindDir.value as THREE.Vector2).set(Math.cos(windAngleRad), Math.sin(windAngleRad))
  })

  return (
    <mesh rotation-x={-Math.PI / 12}>
      <planeGeometry key={meshResolution} ref={geometryRef} args={[width, height, meshResolution, meshResolution]} />
      <primitive object={material} attach="material" />
    </mesh>
  )
}
