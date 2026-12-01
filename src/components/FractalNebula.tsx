'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function FractalNebula() {
  const mountRef = useRef<HTMLDivElement>(null)
  const visible = useRef(true)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x03040a)

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    )
    camera.position.set(0, 0, 6)

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    const geo = new THREE.PlaneGeometry(18, 12, 1, 1)
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uResolution;
        varying vec2 vUv;
        varying vec3 vWorld;

        float hash(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        float noise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x),
                mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
        }
        float fbm(vec3 p) {
          float v = 0.0, a = 0.5;
          for (int i = 0; i < 5; i++) {
            v += a * noise(p);
            p = p * 2.02 + 1.7;
            a *= 0.5;
          }
          return v;
        }

        vec3 warp(vec3 p) {
          vec3 q = vec3(
            fbm(p + vec3(0.0, 0.0, 0.0)),
            fbm(p + vec3(5.2, 1.3, 2.8)),
            fbm(p + vec3(1.7, 9.2, 3.1))
          );
          vec3 r = vec3(
            fbm(p + 4.0 * q + vec3(1.7, 9.2, 0.0)),
            fbm(p + 4.0 * q + vec3(8.3, 2.8, 1.0)),
            fbm(p + 4.0 * q + vec3(0.0, 3.1, 5.2))
          );
          return p + 2.4 * r;
        }

        void main() {
          vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
          vec3 p = vec3(uv * 3.2, uTime * 0.08);
          p += vec3(sin(uTime * 0.07) * 0.4, cos(uTime * 0.05) * 0.3, 0.0);

          vec3 wp = warp(p);
          float n = fbm(wp);

          float e = 0.015;
          float nx = fbm(warp(p + vec3(e, 0.0, 0.0))) - n;
          float ny = fbm(warp(p + vec3(0.0, e, 0.0))) - n;
          vec3 normal = normalize(vec3(nx, ny, 0.12));

          vec3 lightDir = normalize(vec3(0.4, 0.6, 1.0));
          float diff = max(dot(normal, lightDir), 0.0);
          float rim = pow(1.0 - max(dot(normal, vec3(0.0, 0.0, 1.0)), 0.0), 2.2);

          vec3 cold = vec3(0.12, 0.25, 0.55);
          vec3 warm = vec3(0.85, 0.35, 0.55);
          vec3 hot = vec3(1.0, 0.75, 0.45);
          float dens = smoothstep(0.35, 0.75, n);
          vec3 base = mix(cold, warm, dens);
          base = mix(base, hot, smoothstep(0.65, 0.9, n));

          vec3 col = base * (0.35 + diff * 0.85) + rim * vec3(0.4, 0.6, 1.0) * 0.6;
          col *= 0.9 + 0.3 * n;

          float vig = 1.0 - smoothstep(0.6, 1.4, length(uv));
          col *= vig;

          float alpha = smoothstep(0.28, 0.55, n) * vig * 0.95;
          if (alpha < 0.03) discard;

          gl_FragColor = vec4(col, alpha);
        }
      `,
    })

    const mesh = new THREE.Mesh(geo, mat)
    scene.add(mesh)

    let time = 0
    let animId: number
    const io = new IntersectionObserver(
      ([e]) => { visible.current = e.isIntersecting },
      { threshold: 0.02 }
    )
    io.observe(container)

    const animate = () => {
      animId = requestAnimationFrame(animate)
      if (!visible.current) return
      time += 0.016
      mat.uniforms.uTime.value = time
      renderer.render(scene, camera)
    }
    animate()

    const onResize = () => {
      const w = container.clientWidth
      const h = container.clientHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
      mat.uniforms.uResolution.value.set(w, h)
    }
    window.addEventListener('resize', onResize)

    return () => {
      io.disconnect()
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      geo.dispose()
      mat.dispose()
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={mountRef}
      style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, background: '#03040a' }}
    />
  )
}
