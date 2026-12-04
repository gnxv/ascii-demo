'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function RiemannZeros() {
  const mountRef = useRef<HTMLDivElement>(null)
  const visible = useRef(true)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x020308)
    scene.fog = new THREE.FogExp2(0x020308, 0.028)

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      70
    )
    camera.position.set(0, 0, 16)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    // More zeros (approximate imaginary parts)
    const zeros = [
      14.13, 21.02, 25.01, 30.42, 32.93, 37.59, 40.92, 43.33, 48.01, 49.77,
      52.97, 56.45, 59.35, 60.83, 65.11, 67.08, 69.55, 72.07, 75.70, 77.14,
      79.34, 82.91, 84.74, 87.43, 88.81, 92.49, 94.65, 95.87, 98.83, 101.32,
      103.73, 105.45, 107.17, 111.03, 111.87, 114.32, 116.23, 118.79, 121.37, 122.95,
      124.26, 127.52, 129.58, 131.09, 133.50, 134.76, 138.12, 139.74, 141.12, 143.11,
      146.00, 147.42, 150.05, 150.93, 153.02, 156.11, 157.60, 158.85, 161.19, 163.03,
      165.54, 167.18, 169.09, 169.91, 173.41, 174.75, 176.44, 178.38, 179.92, 182.21,
    ]

    const points: THREE.Vector3[] = []
    const phases: number[] = []
    zeros.forEach((im, i) => {
      const t = i / (zeros.length - 1)
      const angle = t * Math.PI * 5.5 + Math.sin(t * 12) * 0.4
      const radius = 1.8 + t * 5.2 + Math.sin(t * 8) * 0.6
      const y = (im - 90) * 0.032
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius * 0.65
      ))
      phases.push(Math.random() * Math.PI * 2)
    })

    // Points with size variation
    const pointGeo = new THREE.BufferGeometry().setFromPoints(points)
    const sizes = new Float32Array(points.length)
    const colors = new Float32Array(points.length * 3)
    points.forEach((p, i) => {
      const depth = (p.z + 6) / 12
      sizes[i] = 0.08 + depth * 0.22
      const c = new THREE.Color().setHSL(0.55 + depth * 0.15, 0.7, 0.55 + depth * 0.25)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    })
    pointGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    pointGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

    const pointMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        uniform float uTime;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (280.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.1, d);
          gl_FragColor = vec4(vColor, a * 0.9);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const pointCloud = new THREE.Points(pointGeo, pointMat)
    scene.add(pointCloud)

    // Curved connections
    const curvePoints: THREE.Vector3[] = []
    const curveCount = 90
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]
      const b = points[Math.min(i + 1 + Math.floor(Math.random() * 3), points.length - 1)]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 1.8
      mid.y += (Math.random() - 0.5) * 0.8
      mid.z += (Math.random() - 0.5) * 1.2
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      const pts = curve.getPoints(12)
      curvePoints.push(...pts)
    }

    const curveGeo = new THREE.BufferGeometry().setFromPoints(curvePoints)
    const curveMat = new THREE.LineBasicMaterial({
      color: 0x6688aa,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const curves = new THREE.Line(curveGeo, curveMat)
    scene.add(curves)

    // Pulse particles traveling along some curves
    const pulseCount = 40
    const pulseGeo = new THREE.BufferGeometry()
    const pulsePos = new Float32Array(pulseCount * 3)
    const pulsePhase = new Float32Array(pulseCount)
    for (let i = 0; i < pulseCount; i++) {
      pulsePhase[i] = Math.random()
    }
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3))
    const pulseMat = new THREE.PointsMaterial({
      color: 0xaaddff,
      size: 0.12,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const pulses = new THREE.Points(pulseGeo, pulseMat)
    scene.add(pulses)

    // Ambient dust
    const ambientCount = 220
    const ambientPos = new Float32Array(ambientCount * 3)
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (Math.random() - 0.5) * 18
      ambientPos[i * 3 + 1] = (Math.random() - 0.5) * 10
      ambientPos[i * 3 + 2] = (Math.random() - 0.5) * 14
    }
    const ambientGeo = new THREE.BufferGeometry()
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3))
    const ambientMat = new THREE.PointsMaterial({
      color: 0x445566,
      size: 0.04,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    scene.add(new THREE.Points(ambientGeo, ambientMat))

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
      time += 0.006

      // Gentle breathing of points
      const pos = pointGeo.attributes.position.array as Float32Array
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const breathe = Math.sin(time * 0.8 + phases[i]) * 0.12
        pos[i * 3] = p.x + breathe * 0.3
        pos[i * 3 + 1] = p.y + Math.sin(time * 0.5 + phases[i] * 1.3) * 0.08
        pos[i * 3 + 2] = p.z + breathe * 0.2
      }
      pointGeo.attributes.position.needsUpdate = true

      // Pulse movement along curves
      const pPos = pulseGeo.attributes.position.array as Float32Array
      for (let i = 0; i < pulseCount; i++) {
        const idx = Math.floor((pulsePhase[i] + time * 0.15) % 1 * (curvePoints.length - 1))
        const pt = curvePoints[Math.max(0, Math.min(idx, curvePoints.length - 1))]
        pPos[i * 3] = pt.x
        pPos[i * 3 + 1] = pt.y
        pPos[i * 3 + 2] = pt.z
      }
      pulseGeo.attributes.position.needsUpdate = true

      pointCloud.rotation.y = time * 0.25
      curves.rotation.y = time * 0.25
      pulses.rotation.y = time * 0.25

      camera.position.x = Math.sin(time * 0.12) * 1.4
      camera.position.y = Math.sin(time * 0.08) * 0.6
      camera.lookAt(0, 0, 0)

      pointMat.uniforms.uTime.value = time
      renderer.render(scene, camera)
    }
    animate()

    const onResize = () => {
      camera.aspect = container.clientWidth / container.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    return () => {
      io.disconnect()
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
      renderer.dispose()
      pointGeo.dispose()
      pointMat.dispose()
      curveGeo.dispose()
      curveMat.dispose()
      pulseGeo.dispose()
      pulseMat.dispose()
      ambientGeo.dispose()
      ambientMat.dispose()
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={mountRef}
      style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, background: '#020308' }}
    />
  )
}
