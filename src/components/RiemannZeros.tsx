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
    scene.fog = new THREE.FogExp2(0x020308, 0.035)

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      60
    )
    camera.position.set(0, 0, 14)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    // Approximate first non-trivial zeros of zeta (imaginary parts)
    const zeros = [
      14.13, 21.02, 25.01, 30.42, 32.93, 37.59, 40.92, 43.33, 48.01, 49.77,
      52.97, 56.45, 59.35, 60.83, 65.11, 67.08, 69.55, 72.07, 75.70, 77.14,
      79.34, 82.91, 84.74, 87.43, 88.81, 92.49, 94.65, 95.87, 98.83, 101.32,
    ]

    const points: THREE.Vector3[] = []
    zeros.forEach((im, i) => {
      const t = i / (zeros.length - 1)
      const angle = t * Math.PI * 4.2
      const radius = 2.2 + t * 3.8
      const y = (im - 50) * 0.045
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius * 0.7
      ))
    })

    // Points
    const pointGeo = new THREE.BufferGeometry().setFromPoints(points)
    const pointMat = new THREE.PointsMaterial({
      color: 0x88ccff,
      size: 0.18,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const pointCloud = new THREE.Points(pointGeo, pointMat)
    scene.add(pointCloud)

    // Connections between nearby zeros
    const linePositions: number[] = []
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < Math.min(i + 4, points.length); j++) {
        const a = points[i]
        const b = points[j]
        linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z)
      }
    }
    const lineGeo = new THREE.BufferGeometry()
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3))
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x446688,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const lines = new THREE.LineSegments(lineGeo, lineMat)
    scene.add(lines)

    // Soft ambient points around
    const ambientCount = 180
    const ambientPos = new Float32Array(ambientCount * 3)
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (Math.random() - 0.5) * 16
      ambientPos[i * 3 + 1] = (Math.random() - 0.5) * 8
      ambientPos[i * 3 + 2] = (Math.random() - 0.5) * 12
    }
    const ambientGeo = new THREE.BufferGeometry()
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3))
    const ambientMat = new THREE.PointsMaterial({
      color: 0x334455,
      size: 0.06,
      transparent: true,
      opacity: 0.4,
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
      time += 0.005

      pointCloud.rotation.y = time * 0.4
      lines.rotation.y = time * 0.4

      camera.position.x = Math.sin(time * 0.15) * 1.2
      camera.lookAt(0, 0, 0)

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
      lineGeo.dispose()
      lineMat.dispose()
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
