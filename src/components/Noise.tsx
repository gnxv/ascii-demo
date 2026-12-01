'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function Noise() {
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1))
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
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec2 uResolution;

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
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p = p * 2.05 + 1.7;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
          vec3 p = vec3(uv * 2.6, uTime * 0.06);
          p += vec3(sin(uTime * 0.05) * 0.3, cos(uTime * 0.04) * 0.25, 0.0);

          vec3 q = vec3(fbm(p), fbm(p + vec3(5.2, 1.3, 0.0)), fbm(p + vec3(1.7, 0.0, 2.8)));
          vec3 wp = p + 1.6 * q;
          float n = fbm(wp);

          float e = 0.02;
          float nx = fbm(wp + vec3(e, 0.0, 0.0)) - n;
          float ny = fbm(wp + vec3(0.0, e, 0.0)) - n;
          vec3 normal = normalize(vec3(nx, ny, 0.15));

          vec3 lightDir = normalize(vec3(0.3, 0.5, 1.0));
          float diff = max(dot(normal, lightDir), 0.0);
          float rim = pow(1.0 - max(normal.z, 0.0), 2.0);

          vec3 cold = vec3(0.1, 0.22, 0.5);
          vec3 warm = vec3(0.8, 0.32, 0.5);
          vec3 hot = vec3(1.0, 0.7, 0.4);
          float dens = smoothstep(0.4, 0.7, n);
          vec3 base = mix(cold, warm, dens);
          base = mix(base, hot, smoothstep(0.65, 0.85, n));

          vec3 col = base * (0.4 + diff * 0.7) + rim * vec3(0.35, 0.55, 0.9) * 0.5;

          float vig = 1.0 - smoothstep(0.7, 1.5, length(uv));
          col *= vig;

          float alpha = smoothstep(0.32, 0.5, n) * vig * 0.9;
          if (alpha < 0.04) discard;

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
