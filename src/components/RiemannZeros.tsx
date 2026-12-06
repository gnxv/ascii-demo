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
    scene.fog = new THREE.FogExp2(0x020308, 0.022)

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      80
    )
    camera.position.set(0, 0, 16)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    // More zeros (imaginary parts)
    const zeros = [
      14.13, 21.02, 25.01, 30.42, 32.93, 37.59, 40.92, 43.33, 48.01, 49.77,
      52.97, 56.45, 59.35, 60.83, 65.11, 67.08, 69.55, 72.07, 75.70, 77.14,
      79.34, 82.91, 84.74, 87.43, 88.81, 92.49, 94.65, 95.87, 98.83, 101.32,
      103.73, 105.45, 107.17, 111.03, 111.87, 114.32, 116.23, 118.79, 121.37, 122.95,
      124.26, 127.52, 129.58, 131.09, 133.50, 134.76, 138.12, 139.74, 141.12, 143.11,
      146.00, 147.42, 150.05, 150.93, 153.02, 156.11, 157.60, 158.85, 161.19, 163.03,
      165.54, 167.18, 169.09, 169.91, 173.41, 174.75, 176.44, 178.38, 179.92, 182.21,
      184.87, 185.60, 187.23, 189.42, 192.03, 193.08, 195.27, 196.88, 198.02, 201.26,
    ]

    const minIm = zeros[0]
    const maxIm = zeros[zeros.length - 1]
    const imRange = maxIm - minIm

    const points: THREE.Vector3[] = []
    const phases: number[] = []
    zeros.forEach((im, i) => {
      const t = (im - minIm) / imRange
      const angle = t * Math.PI * 5.2
      const radius = 1.8 + t * 5.4
      const y = (im - (minIm + maxIm) / 2) * 0.038
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius * 0.62
      ))
      phases.push(Math.random() * Math.PI * 2)
    })

    // Second spiral (correct spacing, opposite)
    const points2: THREE.Vector3[] = []
    const phases2: number[] = []
    zeros.forEach((im, i) => {
      const t = (im - minIm) / imRange
      const angle = -t * Math.PI * 3.8
      const radius = 2.6 + t * 3.8
      const y = (im - (minIm + maxIm) / 2) * 0.03 + 0.3
      points2.push(new THREE.Vector3(
        Math.cos(angle) * radius * 0.82,
        y,
        Math.sin(angle) * radius * 0.52
      ))
      phases2.push(Math.random() * Math.PI * 2)
    })

    const fadeAt = (t: number) => {
      const edge = 0.1
      if (t < edge) return t / edge
      if (t > 1 - edge) return (1 - t) / edge
      return 1
    }

    // Main points
    const pointGeo = new THREE.BufferGeometry().setFromPoints(points)
    const sizes = new Float32Array(points.length)
    const colors = new Float32Array(points.length * 3)
    points.forEach((p, i) => {
      const depth = (p.z + 7) / 14
      const t = (zeros[i] - minIm) / imRange
      const fade = fadeAt(t)
      sizes[i] = (0.09 + depth * 0.2) * (0.4 + fade * 0.6)
      const hue = 0.72 + Math.sin(t * Math.PI * 1.5) * 0.06 + depth * 0.04
      const c = new THREE.Color().setHSL(hue, 0.55, (0.48 + depth * 0.22) * (0.65 + fade * 0.35))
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
        varying float vDepth;
        uniform float uTime;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          gl_PointSize = size * (320.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vDepth;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.08, d);
          float fade = smoothstep(28.0, 8.0, vDepth);
          gl_FragColor = vec4(vColor, a * 0.92 * fade);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const pointCloud = new THREE.Points(pointGeo, pointMat)
    scene.add(pointCloud)

    // Second spiral points (smaller, dimmer)
    const pointGeo2 = new THREE.BufferGeometry().setFromPoints(points2)
    const sizes2 = new Float32Array(points2.length)
    const colors2 = new Float32Array(points2.length * 3)
    points2.forEach((p, i) => {
      const depth = (p.z + 7) / 14
      const t = (zeros[i] - minIm) / imRange
      const fade = fadeAt(t)
      sizes2[i] = (0.045 + depth * 0.1) * (0.5 + fade * 0.5)
      const hue = 0.68 + Math.sin(t * Math.PI) * 0.04
      const c = new THREE.Color().setHSL(hue, 0.38, (0.28 + depth * 0.1) * (0.55 + fade * 0.35))
      colors2[i * 3] = c.r
      colors2[i * 3 + 1] = c.g
      colors2[i * 3 + 2] = c.b
    })
    pointGeo2.setAttribute('size', new THREE.BufferAttribute(sizes2, 1))
    pointGeo2.setAttribute('color', new THREE.BufferAttribute(colors2, 3))
    const pointMat2 = pointMat.clone()
    const pointCloud2 = new THREE.Points(pointGeo2, pointMat2)
    scene.add(pointCloud2)

    // Near connections (main)
    const nearCurves: THREE.Vector3[] = []
    const nearBase: THREE.Vector3[] = []
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]
      const b = points[Math.min(i + 1, points.length - 1)]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.8
      mid.y += (Math.random() - 0.5) * 0.4
      mid.z += (Math.random() - 0.5) * 0.6
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      const pts = curve.getPoints(8)
      nearCurves.push(...pts)
      nearBase.push(...pts.map(p => p.clone()))
    }

    // Tip lines on main spiral (3 short links near the start)
    const tipCurves: THREE.Vector3[] = []
    for (let k = 0; k < 3; k++) {
      const i = 1 + k * 2
      const j = Math.min(i + 2 + Math.floor(Math.random() * 3), 12)
      const a = points[i]
      const b = points[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.5
      mid.y += (Math.random() - 0.5) * 0.25
      mid.z += (Math.random() - 0.5) * 0.35
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      tipCurves.push(...curve.getPoints(6))
    }

    // Top tip lines on main spiral (3 short links near the end)
    const topTipCurves: THREE.Vector3[] = []
    const n = points.length
    for (let k = 0; k < 3; k++) {
      const i = n - 12 + k * 2
      const j = Math.min(i + 2 + Math.floor(Math.random() * 3), n - 1)
      if (i < 0 || j <= i) continue
      const a = points[i]
      const b = points[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.5
      mid.y += (Math.random() - 0.5) * 0.25
      mid.z += (Math.random() - 0.5) * 0.35
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      topTipCurves.push(...curve.getPoints(6))
    }

    // Top inter-level links on main (4 medium-distance near the end)
    const topMidCurves: THREE.Vector3[] = []
    for (let k = 0; k < 4; k++) {
      const i = n - 25 + k * 3
      const offset = 6 + Math.floor(Math.random() * 8)
      const j = Math.min(i + offset, n - 1)
      if (i < 0 || j <= i) continue
      const a = points[i]
      const b = points[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 1.0
      mid.y += (Math.random() - 0.5) * 0.5
      mid.z += (Math.random() - 0.5) * 0.7
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      topMidCurves.push(...curve.getPoints(7))
    }

    // Difference-based links (close to π, 2π, e, or small primes)
    const targets = [Math.PI, Math.PI * 2, Math.E, 5, 7, 11, 13]
    const midCurves: THREE.Vector3[] = []
    const usedPairs = new Set<string>()
    for (let i = 0; i < zeros.length; i++) {
      for (let j = i + 3; j < zeros.length && j < i + 25; j++) {
        const diff = Math.abs(zeros[j] - zeros[i])
        let best = Infinity
        for (const t of targets) {
          const d = Math.abs(diff - t)
          if (d < best) best = d
        }
        if (best < 0.35 && midCurves.length < 40 * 8) {
          const key = i + '-' + j
          if (usedPairs.has(key)) continue
          usedPairs.add(key)
          const a = points[i]
          const b = points[j]
          const mid = a.clone().lerp(b, 0.5)
          mid.x += (Math.random() - 0.5) * 0.9
          mid.y += (Math.random() - 0.5) * 0.45
          mid.z += (Math.random() - 0.5) * 0.65
          const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
          midCurves.push(...curve.getPoints(7))
        }
      }
    }

    // Second spiral connections (fewer, subtler)
    const nearCurves2: THREE.Vector3[] = []
    const nearBase2: THREE.Vector3[] = []
    for (let i = 0; i < points2.length - 1; i++) {
      if (Math.random() > 0.7) continue
      const a = points2[i]
      const b = points2[Math.min(i + 1, points2.length - 1)]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.5
      mid.y += (Math.random() - 0.5) * 0.25
      mid.z += (Math.random() - 0.5) * 0.4
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      const pts = curve.getPoints(6)
      nearCurves2.push(...pts)
      nearBase2.push(...pts.map(p => p.clone()))
    }

    // Tip lines on second spiral (3 short links near the start)
    const tipCurves2: THREE.Vector3[] = []
    for (let k = 0; k < 3; k++) {
      const i = 1 + k * 2
      const j = Math.min(i + 2 + Math.floor(Math.random() * 3), 12)
      const a = points2[i]
      const b = points2[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.4
      mid.y += (Math.random() - 0.5) * 0.2
      mid.z += (Math.random() - 0.5) * 0.3
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      tipCurves2.push(...curve.getPoints(5))
    }

    // Top tip lines on second spiral (3 short links near the end)
    const topTipCurves2: THREE.Vector3[] = []
    const n2 = points2.length
    for (let k = 0; k < 3; k++) {
      const i = n2 - 12 + k * 2
      const j = Math.min(i + 2 + Math.floor(Math.random() * 3), n2 - 1)
      if (i < 0 || j <= i) continue
      const a = points2[i]
      const b = points2[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.4
      mid.y += (Math.random() - 0.5) * 0.2
      mid.z += (Math.random() - 0.5) * 0.3
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      topTipCurves2.push(...curve.getPoints(5))
    }

    // Top inter-level links on second spiral (4 medium-distance near the end)
    const topMidCurves2: THREE.Vector3[] = []
    for (let k = 0; k < 4; k++) {
      const i = n2 - 22 + k * 3
      const offset = 5 + Math.floor(Math.random() * 7)
      const j = Math.min(i + offset, n2 - 1)
      if (i < 0 || j <= i) continue
      const a = points2[i]
      const b = points2[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.8
      mid.y += (Math.random() - 0.5) * 0.4
      mid.z += (Math.random() - 0.5) * 0.55
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      topMidCurves2.push(...curve.getPoints(6))
    }

    // Few cross links between spirals (~10)
    const crossCurves: THREE.Vector3[] = []
    for (let k = 0; k < 10; k++) {
      const i = Math.floor(Math.random() * points.length)
      const j = Math.min(i + Math.floor(Math.random() * 5), points2.length - 1)
      const a = points[i]
      const b = points2[j]
      const mid = a.clone().lerp(b, 0.5)
      mid.x += (Math.random() - 0.5) * 0.8
      mid.y += (Math.random() - 0.5) * 0.4
      mid.z += (Math.random() - 0.5) * 0.6
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
      crossCurves.push(...curve.getPoints(6))
    }

    const nearGeo = new THREE.BufferGeometry().setFromPoints(nearCurves)
    const nearMat = new THREE.LineBasicMaterial({
      color: 0x8877cc,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const nearLines = new THREE.Line(nearGeo, nearMat)
    scene.add(nearLines)

    const tipGeo = new THREE.BufferGeometry().setFromPoints(tipCurves)
    const tipMat = new THREE.LineBasicMaterial({
      color: 0x7a6aaa,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const tipLines = new THREE.Line(tipGeo, tipMat)
    scene.add(tipLines)

    const topTipGeo = new THREE.BufferGeometry().setFromPoints(topTipCurves)
    const topTipMat = new THREE.LineBasicMaterial({
      color: 0x7a6aaa,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const topTipLines = new THREE.Line(topTipGeo, topTipMat)
    scene.add(topTipLines)

    const topMidGeo = new THREE.BufferGeometry().setFromPoints(topMidCurves)
    const topMidMat = new THREE.LineBasicMaterial({
      color: 0x6a5a99,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const topMidLines = new THREE.Line(topMidGeo, topMidMat)
    scene.add(topMidLines)

    const midGeo = new THREE.BufferGeometry().setFromPoints(midCurves)
    const midMat = new THREE.LineBasicMaterial({
      color: 0x6a5a99,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const midLines = new THREE.Line(midGeo, midMat)
    scene.add(midLines)

    const nearGeo2 = new THREE.BufferGeometry().setFromPoints(nearCurves2)
    const nearMat2 = new THREE.LineBasicMaterial({
      color: 0x6a5a88,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const nearLines2 = new THREE.Line(nearGeo2, nearMat2)
    scene.add(nearLines2)

    const tipGeo2 = new THREE.BufferGeometry().setFromPoints(tipCurves2)
    const tipMat2 = new THREE.LineBasicMaterial({
      color: 0x5a4a77,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const tipLines2 = new THREE.Line(tipGeo2, tipMat2)
    scene.add(tipLines2)

    const topTipGeo2 = new THREE.BufferGeometry().setFromPoints(topTipCurves2)
    const topTipMat2 = new THREE.LineBasicMaterial({
      color: 0x5a4a77,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const topTipLines2 = new THREE.Line(topTipGeo2, topTipMat2)
    scene.add(topTipLines2)

    const topMidGeo2 = new THREE.BufferGeometry().setFromPoints(topMidCurves2)
    const topMidMat2 = new THREE.LineBasicMaterial({
      color: 0x5a4a77,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const topMidLines2 = new THREE.Line(topMidGeo2, topMidMat2)
    scene.add(topMidLines2)

    const crossGeo = new THREE.BufferGeometry().setFromPoints(crossCurves)
    const crossMat = new THREE.LineBasicMaterial({
      color: 0x5a4a77,
      transparent: true,
      opacity: 0.09,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const crossLines = new THREE.Line(crossGeo, crossMat)
    scene.add(crossLines)

    // Bright pulses (main only — large)
    const pulseCount = 40
    const pulseGeo = new THREE.BufferGeometry()
    const pulsePos = new Float32Array(pulseCount * 3)
    const pulsePhase = new Float32Array(pulseCount)
    const pulseSpeed = new Float32Array(pulseCount)
    for (let i = 0; i < pulseCount; i++) {
      pulsePhase[i] = Math.random()
      pulseSpeed[i] = 0.07 + Math.random() * 0.1
    }
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3))
    const pulseMat = new THREE.PointsMaterial({
      color: 0xc8c0e8,
      size: 0.14,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const pulses = new THREE.Points(pulseGeo, pulseMat)
    scene.add(pulses)

    // Small runners on mid + cross + second spiral
    const smallCount = 32
    const smallGeo = new THREE.BufferGeometry()
    const smallPos = new Float32Array(smallCount * 3)
    const smallPhase = new Float32Array(smallCount)
    const smallSpeed = new Float32Array(smallCount)
    const smallLane = new Uint8Array(smallCount) // 0=mid, 1=cross, 2=second
    for (let i = 0; i < smallCount; i++) {
      smallPhase[i] = Math.random()
      smallSpeed[i] = 0.04 + Math.random() * 0.06
      smallLane[i] = Math.floor(Math.random() * 3)
    }
    smallGeo.setAttribute('position', new THREE.BufferAttribute(smallPos, 3))
    const smallMat = new THREE.PointsMaterial({
      color: 0x9988bb,
      size: 0.038,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const smallRunners = new THREE.Points(smallGeo, smallMat)
    scene.add(smallRunners)

    // Ambient dust
    const ambientCount = 240
    const ambientPos = new Float32Array(ambientCount * 3)
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (Math.random() - 0.5) * 20
      ambientPos[i * 3 + 1] = (Math.random() - 0.5) * 12
      ambientPos[i * 3 + 2] = (Math.random() - 0.5) * 16
    }
    const ambientGeo = new THREE.BufferGeometry()
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3))
    const ambientMat = new THREE.PointsMaterial({
      color: 0x3a3055,
      size: 0.03,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    scene.add(new THREE.Points(ambientGeo, ambientMat))

    const mouse = new THREE.Vector2(999, 999)
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    }
    container.addEventListener('pointermove', onMove)
    container.addEventListener('pointerleave', () => mouse.set(999, 999))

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
      time += 0.0055

      // Main breathing + mouse
      const pos = pointGeo.attributes.position.array as Float32Array
      const mouseWorld = new THREE.Vector3(mouse.x * 6, mouse.y * 4, 0)
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        const breathe = Math.sin(time * 1.2 + phases[i]) * 0.08
        let px = p.x + breathe * 0.2
        let py = p.y + Math.sin(time * 0.65 + phases[i] * 1.1) * 0.05
        let pz = p.z + breathe * 0.15

        if (mouse.x < 10) {
          const dx = px - mouseWorld.x
          const dy = py - mouseWorld.y
          const d = Math.sqrt(dx * dx + dy * dy)
          if (d < 3.2 && d > 0.1) {
            const force = (3.2 - d) * 0.07
            px += (dx / d) * force
            py += (dy / d) * force
          }
        }
        pos[i * 3] = px
        pos[i * 3 + 1] = py
        pos[i * 3 + 2] = pz
      }
      pointGeo.attributes.position.needsUpdate = true

      // Second spiral gentle breathing
      const pos2 = pointGeo2.attributes.position.array as Float32Array
      for (let i = 0; i < points2.length; i++) {
        const p = points2[i]
        const breathe = Math.sin(time * 0.75 + phases2[i]) * 0.05
        pos2[i * 3] = p.x + breathe * 0.15
        pos2[i * 3 + 1] = p.y + Math.sin(time * 0.5 + phases2[i] * 0.8) * 0.03
        pos2[i * 3 + 2] = p.z + breathe * 0.1
      }
      pointGeo2.attributes.position.needsUpdate = true

      // Wave on main lines
      const nearPos = nearGeo.attributes.position.array as Float32Array
      for (let i = 0; i < nearBase.length; i++) {
        const base = nearBase[i]
        const wave = Math.sin(time * 1.1 + i * 0.07) * 0.1
        const wave2 = Math.cos(time * 0.65 + i * 0.04) * 0.06
        nearPos[i * 3] = base.x + wave
        nearPos[i * 3 + 1] = base.y + wave2 * 0.5
        nearPos[i * 3 + 2] = base.z + wave * 0.6
      }
      nearGeo.attributes.position.needsUpdate = true

      // Subtle wave on second spiral lines
      const nearPos2 = nearGeo2.attributes.position.array as Float32Array
      for (let i = 0; i < nearBase2.length; i++) {
        const base = nearBase2[i]
        const wave = Math.sin(time * 0.7 + i * 0.05) * 0.06
        nearPos2[i * 3] = base.x + wave * 0.6
        nearPos2[i * 3 + 1] = base.y + wave * 0.3
        nearPos2[i * 3 + 2] = base.z + wave * 0.4
      }
      nearGeo2.attributes.position.needsUpdate = true

      // Large pulses only on main near
      const pPos = pulseGeo.attributes.position.array as Float32Array
      for (let i = 0; i < pulseCount; i++) {
        const tPulse = (pulsePhase[i] + time * pulseSpeed[i]) % 1
        const idx = Math.floor(tPulse * (nearCurves.length - 1))
        const pt = nearCurves[Math.max(0, Math.min(idx, nearCurves.length - 1))]
        pPos[i * 3] = pt.x
        pPos[i * 3 + 1] = pt.y
        pPos[i * 3 + 2] = pt.z
      }
      pulseGeo.attributes.position.needsUpdate = true

      // Small runners on mid / cross / second
      const sPos = smallGeo.attributes.position.array as Float32Array
      for (let i = 0; i < smallCount; i++) {
        const t = (smallPhase[i] + time * smallSpeed[i]) % 1
        let pts: THREE.Vector3[]
        if (smallLane[i] === 0) pts = midCurves
        else if (smallLane[i] === 1) pts = crossCurves
        else pts = nearCurves2
        if (pts.length < 2) continue
        const idx = Math.floor(t * (pts.length - 1))
        const pt = pts[Math.max(0, Math.min(idx, pts.length - 1))]
        sPos[i * 3] = pt.x
        sPos[i * 3 + 1] = pt.y
        sPos[i * 3 + 2] = pt.z
      }
      smallGeo.attributes.position.needsUpdate = true

      const rot = time * 0.16
      pointCloud.rotation.y = rot
      nearLines.rotation.y = rot
      tipLines.rotation.y = rot
      topTipLines.rotation.y = rot
      topMidLines.rotation.y = rot
      midLines.rotation.y = rot
      pulses.rotation.y = rot

      pointCloud2.rotation.y = -time * 0.09
      nearLines2.rotation.y = -time * 0.09
      tipLines2.rotation.y = -time * 0.09
      topTipLines2.rotation.y = -time * 0.09
      topMidLines2.rotation.y = -time * 0.09
      crossLines.rotation.y = (rot - time * 0.09) * 0.5

      camera.position.x = Math.sin(time * 0.09) * 1.5
      camera.position.y = Math.sin(time * 0.06) * 0.6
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
      container.removeEventListener('pointermove', onMove)
      renderer.dispose()
      pointGeo.dispose()
      pointMat.dispose()
      pointGeo2.dispose()
      pointMat2.dispose()
      nearGeo.dispose()
      nearMat.dispose()
      tipGeo.dispose()
      tipMat.dispose()
      topTipGeo.dispose()
      topTipMat.dispose()
      topMidGeo.dispose()
      topMidMat.dispose()
      midGeo.dispose()
      midMat.dispose()
      nearGeo2.dispose()
      nearMat2.dispose()
      tipGeo2.dispose()
      tipMat2.dispose()
      topTipGeo2.dispose()
      topTipMat2.dispose()
      topMidGeo2.dispose()
      topMidMat2.dispose()
      crossGeo.dispose()
      crossMat.dispose()
      pulseGeo.dispose()
      pulseMat.dispose()
      smallGeo.dispose()
      smallMat.dispose()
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
