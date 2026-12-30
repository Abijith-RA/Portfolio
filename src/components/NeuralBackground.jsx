import { useEffect, useRef } from 'react';

export default function NeuralBackground({ density = 'high', opacity = 0.45 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let isIntersecting = true;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const isReducedMotion = (() => {
      try {
        if (typeof window === 'undefined') return false;
        const mediaQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        return mediaQuery ? (mediaQuery.matches && !window.chrome) : false;
      } catch {
        return false;
      }
    })();

    const mouse = { x: -1000, y: -1000, active: false };

    const getTargetNodeCount = (w, h) => {
      const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 768 || ('ontouchstart' in window && window.innerWidth <= 1024));
      if (isMobile) {
        return density === 'high' ? 24 : 14;
      }
      const area = w > 0 && h > 0 ? w * h : 1000 * 600;
      if (density === 'high') {
        return Math.min(120, Math.max(60, Math.floor(area / 8500)));
      }
      return Math.min(45, Math.max(20, Math.floor(area / 16000)));
    };

    let nodes = [];

    const initNodes = () => {
      const count = getTargetNodeCount(width, height);
      nodes = [];
      const speedMult = density === 'high' ? 0.24 : 0.16;

      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * (width || 1000),
          y: Math.random() * (height || 600),
          vx: (Math.random() - 0.5) * (isReducedMotion ? 0.03 : speedMult),
          vy: (Math.random() - 0.5) * (isReducedMotion ? 0.03 : speedMult),
          phase: Math.random() * Math.PI * 2,
          baseRadius: Math.random() * 1.3 + 1.2,
          color: Math.random() > 0.35 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(161, 161, 170, 0.45)',
        });
      }
    };

    initNodes();

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
      initNodes();
    };

    const handleGlobalMouseMove = (e) => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (x >= -100 && x <= rect.width + 100 && y >= -100 && y <= rect.height + 100) {
        mouse.x = x;
        mouse.y = y;
        mouse.active = true;
      } else {
        mouse.active = false;
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry.isIntersecting;
        if (isIntersecting && !animationFrameId) {
          draw();
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(canvas);
    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleGlobalMouseMove);

    let time = 0;
    const maxConnectionDist = density === 'high' ? 160 : 120;
    const cellSize = maxConnectionDist;

    const draw = () => {
      if (!isIntersecting) {
        animationFrameId = null;
        return;
      }

      time += 0.01;
      ctx.clearRect(0, 0, width, height);

      const grid = new Map();

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const cellX = Math.floor(node.x / cellSize);
        const cellY = Math.floor(node.y / cellSize);
        const cellKey = `${cellX},${cellY}`;
        if (!grid.has(cellKey)) grid.set(cellKey, []);
        grid.get(cellKey).push(i);
      }

      const processedPairs = new Set();
      const maxDistSq = maxConnectionDist * maxConnectionDist;
      const baseAlphaMult = density === 'high' ? 0.16 : 0.1;

      for (let i = 0; i < nodes.length; i++) {
        const n1 = nodes[i];
        const cellX = Math.floor(n1.x / cellSize);
        const cellY = Math.floor(n1.y / cellSize);

        for (let gx = -1; gx <= 1; gx++) {
          for (let gy = -1; gy <= 1; gy++) {
            const neighborIndices = grid.get(`${cellX + gx},${cellY + gy}`);
            if (!neighborIndices) continue;

            for (let k = 0; k < neighborIndices.length; k++) {
              const j = neighborIndices[k];
              if (i >= j) continue;

              const pairKey = `${i}_${j}`;
              if (processedPairs.has(pairKey)) continue;
              processedPairs.add(pairKey);

              const n2 = nodes[j];
              const dx = n1.x - n2.x;
              const dy = n1.y - n2.y;
              const distSq = dx * dx + dy * dy;

              if (distSq < maxDistSq) {
                const dist = Math.sqrt(distSq);
                const normDist = 1 - dist / maxConnectionDist;
                let alpha = Math.pow(normDist, 1.4) * baseAlphaMult;

                if (mouse.active) {
                  const midX = (n1.x + n2.x) / 2;
                  const midY = (n1.y + n2.y) / 2;
                  const mDistSq = (mouse.x - midX) ** 2 + (mouse.y - midY) ** 2;
                  const mRadius = 130;

                  if (mDistSq < mRadius * mRadius) {
                    const mDist = Math.sqrt(mDistSq);
                    alpha = Math.min(alpha + (1 - mDist / mRadius) * 0.18, 0.35);
                  }
                }

                if (alpha > 0.015) {
                  ctx.beginPath();
                  ctx.moveTo(n1.x, n1.y);
                  ctx.lineTo(n2.x, n2.y);
                  ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
                  ctx.lineWidth = 0.85;
                  ctx.stroke();
                }
              }
            }
          }
        }
      }

      const mouseRepelRadius = 110;

      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!isReducedMotion) {
          node.x += node.vx + Math.cos(time + node.phase) * 0.06;
          node.y += node.vy + Math.sin(time + node.phase) * 0.06;
        }

        if (node.x < 0) { node.x = 0; node.vx *= -1; }
        if (node.x > width) { node.x = width; node.vx *= -1; }
        if (node.y < 0) { node.y = 0; node.vy *= -1; }
        if (node.y > height) { node.y = height; node.vy *= -1; }

        if (mouse.active && !isReducedMotion) {
          const mdx = node.x - mouse.x;
          const mdy = node.y - mouse.y;
          const mdistSq = mdx * mdx + mdy * mdy;

          if (mdistSq < mouseRepelRadius * mouseRepelRadius && mdistSq > 0) {
            const mdist = Math.sqrt(mdistSq);
            const force = (1 - mdist / mouseRepelRadius) * 1.8;
            node.x += (mdx / mdist) * force;
            node.y += (mdy / mdist) * force;
          }
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.baseRadius, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
        opacity
      }}
    />
  );
}
