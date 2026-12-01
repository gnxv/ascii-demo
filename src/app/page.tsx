"use client";

import AsciiJellyfish from "@/components/AsciiJellyfish";
import ThreeFishSchool from "@/components/ThreeFishSchool";
import AsciiBlackHole from "@/components/AsciiBlackHole";
import OceanStorm from "@/components/OceanStorm";
import Nebula from "@/components/Nebula";
import Noise from "@/components/Noise";
import AsciiFrogs from "@/components/AsciiFrogs";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, mouse: { x: number; y: number }) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const onMove = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    canvas.addEventListener("mousemove", onMove);

    let onScreen = true;
    const io = new IntersectionObserver(
      ([e]) => { onScreen = e.isIntersecting },
      { threshold: 0.02 }
    );
    io.observe(canvas);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!onScreen) return;
      t += 0.016;
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      draw(ctx, w, h, t, mouse.current);
    };
    loop();

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousemove", onMove);
    };
  }, [draw]);

  return ref;
}

function Snow() {
  const flakes = useRef<{ x: number; y: number; s: number; v: number; phase: number; char: string }[]>([]);
  const zs = useRef<{ x: number; y: number; age: number; size: number }[]>([]);

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
    if (flakes.current.length === 0) {
      const chars = ["*", "·", "•", "❄", "+", "·", "◦"];
      for (let i = 0; i < 160; i++) {
        flakes.current.push({
          x: Math.random() * w,
          y: Math.random() * h,
          s: 9 + Math.random() * 13,
          v: 0.22 + Math.random() * 1.0,
          phase: Math.random() * Math.PI * 2,
          char: chars[i % chars.length],
        });
      }
    }

    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#050814");
    g.addColorStop(1, "#0c1428");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    flakes.current.forEach((p) => {
      p.y += p.v;
      p.x += Math.sin(t * 0.7 + p.phase) * 0.4;
      if (p.y > h + 10) {
        p.y = -10;
        p.x = Math.random() * w;
      }
      const alpha = 0.32 + Math.sin(t * 1.4 + p.phase) * 0.22;
      ctx.font = `${p.s}px monospace`;
      ctx.fillStyle = `rgba(225, 235, 255, ${alpha})`;
      ctx.fillText(p.char, p.x, p.y);
    });

    // Soft 2.5D sleeping cat
    const cx = w * 0.5;
    const cy = h * 0.58;
    const breath = Math.sin(t * 0.65) * 0.5 + 0.5;
    const s = Math.min(w, h) * 0.11; // ~1/8 scene

    const softEllipse = (x: number, y: number, rx: number, ry: number, color: string) => {
      const grad = ctx.createRadialGradient(x - rx * 0.25, y - ry * 0.3, 0, x, y, Math.max(rx, ry));
      grad.addColorStop(0, color);
      grad.addColorStop(0.6, color.replace("0.9", "0.55").replace("0.85", "0.4"));
      grad.addColorStop(1, "rgba(20, 15, 35, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // Body (breathing)
    const bodyY = cy + breath * 6;
    softEllipse(cx - s * 0.1, bodyY, s * 1.35, s * 0.55 + breath * 8, "rgba(180, 150, 210, 0.9)");
    // Haunch
    softEllipse(cx - s * 0.7, bodyY + s * 0.15, s * 0.55, s * 0.4, "rgba(165, 135, 200, 0.85)");

    // Head
    const hx = cx + s * 0.85;
    const hy = cy - s * 0.25;
    softEllipse(hx, hy, s * 0.42, s * 0.38, "rgba(190, 165, 220, 0.92)");

    // Ears
    ctx.fillStyle = "rgba(175, 145, 205, 0.8)";
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.22, hy - s * 0.25);
    ctx.lineTo(hx - s * 0.12, hy - s * 0.55);
    ctx.lineTo(hx - s * 0.02, hy - s * 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx + s * 0.02, hy - s * 0.22);
    ctx.lineTo(hx + s * 0.12, hy - s * 0.55);
    ctx.lineTo(hx + s * 0.22, hy - s * 0.25);
    ctx.fill();

    // Sleeping eyes + nose
    ctx.strokeStyle = "rgba(40, 25, 60, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.12, hy - s * 0.02);
    ctx.lineTo(hx - s * 0.02, hy - s * 0.02);
    ctx.moveTo(hx + s * 0.02, hy - s * 0.02);
    ctx.lineTo(hx + s * 0.12, hy - s * 0.02);
    ctx.stroke();
    ctx.fillStyle = "rgba(50, 30, 70, 0.6)";
    ctx.beginPath();
    ctx.arc(hx, hy + s * 0.08, s * 0.035, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.strokeStyle = "rgba(170, 140, 200, 0.7)";
    ctx.lineWidth = s * 0.12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - s * 1.3, bodyY + s * 0.1);
    for (let i = 0; i < 12; i++) {
      const px = cx - s * 1.3 - i * s * 0.11;
      const py = bodyY + s * 0.1 + Math.sin(i * 0.5 + t * 0.8) * s * 0.08;
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Floating Z
    if (Math.random() < 0.008) {
      zs.current.push({ x: hx + s * 0.3, y: hy - s * 0.4, age: 0, size: s * 0.35 });
    }
    zs.current = zs.current.filter((z) => z.age < 4);
    zs.current.forEach((z) => {
      z.age += 0.016;
      z.y -= 0.9;
      z.x += Math.sin(z.age * 2) * 0.5;
      const alpha = Math.max(0, 1 - z.age / 4);
      ctx.font = `${z.size}px sans-serif`;
      ctx.fillStyle = `rgba(200, 180, 230, ${alpha * 0.6})`;
      ctx.fillText("z", z.x, z.y);
    });
  };
  const ref = useCanvas(draw);
  return <canvas ref={ref} className="w-full h-full" />;
}

function Physics() {
  const parts = useRef<{ x: number; y: number; vx: number; vy: number; char: string }[]>([]);
  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, mouse: { x: number; y: number }) => {
    if (parts.current.length === 0) {
      const chars = "$%&*+-=#@<>{}[]";
      for (let i = 0; i < 110; i++) {
        parts.current.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 0,
          vy: 0,
          char: chars[i % chars.length],
        });
      }
    }
    ctx.fillStyle = "#08080f";
    ctx.fillRect(0, 0, w, h);
    ctx.font = "16px monospace";

    parts.current.forEach((p, i) => {
      const dx = mouse.x - p.x;
      const dy = mouse.y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      let force = 0;
      if (d < 200) force = (200 - d) * 0.0018;
      if (d < 40) force = -0.12;
      p.vx += (dx / d) * force;
      p.vy += (dy / d) * force;
      parts.current.forEach((o, j) => {
        if (i === j) return;
        const ox = p.x - o.x;
        const oy = p.y - o.y;
        const od = Math.sqrt(ox * ox + oy * oy) || 1;
        if (od < 28) {
          p.vx += (ox / od) * 0.04;
          p.vy += (oy / od) * 0.04;
        }
      });
      p.vx *= 0.965;
      p.vy *= 0.965;
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 10 || p.x > w - 10) p.vx *= -0.8;
      if (p.y < 10 || p.y > h - 10) p.vy *= -0.8;

      const hue = 280 + (i * 7) % 80;
      const alpha = 0.55 + Math.min(d / 200, 1) * 0.4;
      ctx.fillStyle = `hsla(${hue}, 70%, 72%, ${alpha})`;
      ctx.fillText(p.char, p.x, p.y);
    });
  };
  const ref = useCanvas(draw);
  return <canvas ref={ref} className="w-full h-full" />;
}

function Grid() {
  const formulas = [
    "a²-b²=(a-b)(a+b)",
    "(a+b)²=a²+2ab+b²",
    "(a-b)²=a²-2ab+b²",
    "a³+b³=(a+b)(a²-ab+b²)",
    "a³-b³=(a-b)(a²+ab+b²)",
    "(a+b)³=a³+3a²b+3ab²+b³",
    "(a-b)³=a³-3a²b+3ab²-b³",
    "x²-5x+6=(x-2)(x-3)",
    "2x+3=7 → x=2",
    "ax²+bx+c=0",
    "D=b²-4ac",
    "x=(-b±√D)/2a",
    "y=kx+b",
    "y=ax²+bx+c",
    "sin²α+cos²α=1",
    "tanα=sinα/cosα",
    "a/sinA=b/sinB",
    "S=½ab·sinγ",
    "√(a²+b²)=c",
    "log(ab)=log a+log b",
    "aⁿ·aᵐ=aⁿ⁺ᵐ",
    "(aⁿ)ᵐ=aⁿᵐ",
    "1/a + 1/b = (a+b)/ab",
    "x²+y²=r²",
    "(x-a)²+(y-b)²=r²",
    "a(b+c)=ab+ac",
    "(x+y)(x-y)=x²-y²",
    "x²+2xy+y²=(x+y)²",
    "√a · √b = √(ab)",
    "a⁰=1",
    "a¹=a",
  ];

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, mouse: { x: number; y: number }) => {
    ctx.fillStyle = "#06060a";
    ctx.fillRect(0, 0, w, h);
    const cols = 32;
    const rows = 18;
    const cw = w / cols;
    const ch = h / rows;
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cw + cw / 2;
        const py = y * ch + ch / 2;
        const dx = mouse.x - px;
        const dy = mouse.y - py;
        const d = Math.sqrt(dx * dx + dy * dy);
        const influence = Math.max(0, 1 - d / 220);
        const offsetX = dx * influence * 0.35;
        const offsetY = dy * influence * 0.35;
        const noise = Math.sin(x * 0.4 + y * 0.3 + t * 1.2) * 0.5 + 0.5;

        const lightness = 48 + influence * 35 + noise * 12;
        const hue = 200 + influence * 80 + (x + y) * 2;
        ctx.fillStyle = `hsl(${hue % 360}, 65%, ${lightness}%)`;

        if (influence > 0.35) {
          const idx = (y * cols + x) % formulas.length;
          ctx.font = "9px monospace";
          ctx.fillText(formulas[idx], px + offsetX, py + offsetY);
          ctx.font = "11px monospace";
        } else if (noise > 0.65) {
          ctx.fillText("·", px + offsetX, py + offsetY);
        } else {
          const mathChars = "0123456789abcnxyzABCXYZ+-*/=<>()[]{}αβγδεθλπσωΣΔΩ√∞∂∫∑∏≠≤≥±×÷·";
          const char = mathChars[(x * 11 + y * 17 + (t * 6) | 0) % mathChars.length];
          ctx.fillText(char, px + offsetX, py + offsetY);
        }
      }
    }
  };
  const ref = useCanvas(draw);
  return <canvas ref={ref} className="w-full h-full" />;
}

export default function Home() {
  useEffect(() => {
    const lenis = new Lenis({ duration: 1.2, smoothWheel: true });
    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    return () => lenis.destroy();
  }, []);

  const scenes = [
    { id: "jellyfish", title: "", component: <AsciiJellyfish />, bg: "bg-black" },
    { id: "nebula", title: "", component: <Nebula />, bg: "bg-black" },
    { id: "fish", title: "", component: <ThreeFishSchool />, bg: "bg-black" },
    { id: "blackhole", title: "", component: <AsciiBlackHole />, bg: "bg-black" },
    { id: "ocean", title: "", component: <OceanStorm />, bg: "bg-black" },
    { id: "frogs", title: "", component: <AsciiFrogs />, bg: "bg-green-950" },
    { id: "noise", title: "", component: <Noise />, bg: "bg-black" },
    { id: "snow", title: "", component: <Snow />, bg: "bg-slate-950" },
    { id: "physics", title: "", component: <Physics />, bg: "bg-zinc-950" },
    { id: "grid", title: "", component: <Grid />, bg: "bg-black" },
  ];

  return (
    <main className="bg-black text-white">

      {scenes.map((s, i) => (
        <section key={i} id={s.id} className={`relative h-screen ${s.bg} flex items-center justify-center`}>
          <div className="absolute inset-0">{s.component}</div>
        </section>
      ))}

      <footer className="py-12 text-center text-xs opacity-40">
        ASCII DEMO
      </footer>
    </main>
  );
}
