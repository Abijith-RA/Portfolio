import { useEffect, useRef } from 'react';

export default function SkillBubblesArena({ skills = [] }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let width = 0;
    let height = 0;

    const mouse = { x: -1000, y: -1000, active: false, isDown: false };
    const shockwaves = [];
    const particles = [];
    const wallRipples = [];

    const defaultUserSkills = [
      { name: 'Python' },
      { name: 'NumPy' },
      { name: 'Pandas' },
      { name: 'Matplotlib' },
      { name: 'Git' }
    ];

    const rawList = Array.isArray(skills) && skills.length > 0 ? skills : defaultUserSkills;

    const activeList = rawList
      .map((item) => {
        if (!item) return null;
        if (typeof item === 'string') return { name: item.trim() };
        if (typeof item === 'object') {
          const label = item.name || item.title || item.skill_name || item.skill || '';
          return { name: String(label).trim() };
        }
        return null;
      })
      .filter((item) => item && item.name.length > 0);

    const displaySkills = activeList.length > 0 ? activeList : defaultUserSkills;

    let nodes = [];

    const spawnParticles = (x, y, count = 10, color = '#e4e4e7') => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3.6 + 1.1;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.9,
          size: Math.random() * 2.2 + 1.2,
          color
        });
      }
    };

    const addWallRipple = (x, y, isVertical = false) => {
      if (wallRipples.length > 15) wallRipples.shift();
      wallRipples.push({
        x,
        y,
        radius: 4,
        maxRadius: 34,
        alpha: 0.75,
        isVertical
      });
    };

    const updateDimensions = () => {
      const rect = container.getBoundingClientRect();
      width = canvas.width = rect.width;
      height = canvas.height = rect.height;

      if (width === 0 || height === 0) return;

      const isMobile = width <= 768;
      const total = displaySkills.length;
      const baseHeight = isMobile ? 430 : 500;
      const extraThreshold = isMobile ? 12 : 14;
      const perRowCount = isMobile ? 3 : 4;
      const extraRows = total > extraThreshold ? Math.ceil((total - extraThreshold) / perRowCount) : 0;
      const dynamicHeight = baseHeight + Math.min(isMobile ? 160 : 150, extraRows * (isMobile ? 44 : 46));
      if (container.style.height !== `${dynamicHeight}px`) {
        container.style.height = `${dynamicHeight}px`;
        height = canvas.height = dynamicHeight;
      }

      const pad = isMobile ? 45 : 75;
      const usableW = Math.max(100, width - pad * 2);
      const usableH = Math.max(100, height - pad * 2);

      const cols = Math.ceil(Math.sqrt(total * (usableW / usableH)));
      const rows = Math.ceil(total / cols);
      const cellW = usableW / cols;
      const cellH = usableH / rows;
      const radiusScale = total > 14 ? Math.max(0.74, 1 - (total - 14) * 0.02) : 1;

      nodes = displaySkills.map((s, idx) => {
        const text = s.name;
        const radius = isMobile
          ? Math.max(30, Math.min(52, (text.length * 5 + 18) * radiusScale))
          : Math.max(34, Math.min(60, (text.length * 5.8 + 22) * radiusScale));

        const col = idx % cols;
        const row = Math.floor(idx / cols);

        const initialX = pad + col * cellW + cellW / 2 + (Math.random() - 0.5) * (cellW * 0.4);
        const initialY = pad + row * cellH + cellH / 2 + (Math.random() - 0.5) * (cellH * 0.4);

        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 0.75 + 0.55;

        return {
          id: idx,
          name: text,
          radius,
          x: Math.max(radius + 15, Math.min(width - radius - 15, initialX)),
          y: Math.max(radius + 15, Math.min(height - radius - 15, initialY)),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          isHovered: false,
          energy: 0
        };
      });
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });
    resizeObserver.observe(container);

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.isDown = false;
    };

    const triggerExplosiveShockwave = (clickX, clickY) => {
      if (shockwaves.length >= 3) return;

      mouse.isDown = true;
      const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 768 || 'ontouchstart' in window);

      shockwaves.push({
        x: clickX,
        y: clickY,
        radius: 8,
        maxRadius: isMobile ? 240 : 320,
        speed: isMobile ? 8.5 : 7.0,
        alpha: 0.9,
        color: '#ffffff',
        width: 2.2
      });

      if (shockwaves.length < 3 && !isMobile) {
        shockwaves.push({
          x: clickX,
          y: clickY,
          radius: 2,
          maxRadius: 210,
          speed: 5.2,
          alpha: 0.65,
          color: '#a1a1aa',
          width: 1.5
        });
      }

      spawnParticles(clickX, clickY, isMobile ? 8 : 14, '#e4e4e7');

      nodes.forEach((n) => {
        const dx = n.x - clickX;
        const dy = n.y - clickY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < n.radius + 60) {
          n.energy = 1.0;
          const launchAngle = Math.atan2(dy, dx) || Math.random() * Math.PI * 2;
          const impulse = (1 - dist / (n.radius + 180)) * (isMobile ? 7 : 10.5) + 2.5;
          n.vx += Math.cos(launchAngle) * impulse;
          n.vy += Math.sin(launchAngle) * impulse;
          spawnParticles(n.x, n.y, isMobile ? 5 : 9, '#ffffff');
        }
      });
    };

    const handleMouseDown = (e) => {
      const rect = canvas.getBoundingClientRect();
      triggerExplosiveShockwave(e.clientX - rect.left, e.clientY - rect.top);
    };

    const handleTouchStart = (e) => {
      if (e.touches && e.touches[0]) {
        const rect = canvas.getBoundingClientRect();
        const touchX = e.touches[0].clientX - rect.left;
        const touchY = e.touches[0].clientY - rect.top;
        mouse.x = touchX;
        mouse.y = touchY;
        mouse.active = true;
        triggerExplosiveShockwave(touchX, touchY);
      }
    };

    const handleTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.touches[0].clientX - rect.left;
        mouse.y = e.touches[0].clientY - rect.top;
        mouse.active = true;
      }
    };

    const handleMouseUp = () => {
      mouse.isDown = false;
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseleave', handleMouseLeave);
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: true });

    let time = 0;

    const draw = () => {
      time += 0.015;

      ctx.clearRect(0, 0, width, height);

      if (width === 0 || height === 0) {
        animationFrameId = requestAnimationFrame(draw);
        return;
      }

      // 1. Subtle Ambient Grid
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1;

      const gridSize = 48;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Wall Impact Kinetic Ripples
      for (let i = wallRipples.length - 1; i >= 0; i--) {
        const wr = wallRipples[i];
        wr.radius += 1.7;
        wr.alpha -= 0.032;

        if (wr.alpha <= 0 || wr.radius >= wr.maxRadius) {
          wallRipples.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(wr.x, wr.y, wr.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, wr.alpha * 0.55)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.radius += sw.speed;
        sw.alpha -= 0.018;

        if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
          shockwaves.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, sw.alpha * 0.65)})`;
        ctx.lineWidth = sw.width;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.restore();

        nodes.forEach((n) => {
          const dx = n.x - sw.x;
          const dy = n.y - sw.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (Math.abs(dist - sw.radius) < 35 && dist > 0) {
            const pushForce = (1 - sw.radius / sw.maxRadius) * 4.5;
            n.vx += (dx / dist) * pushForce;
            n.vy += (dy / dist) * pushForce;
            n.energy = Math.min(1.0, n.energy + 0.35);
          }
        });
      }

      // 4. Monochrome Sparks
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.alpha -= 0.024;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fill();
        ctx.restore();
      }

      // 5. Physics & Wall Bouncing
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];

        if (n.energy > 0) n.energy -= 0.015;

        n.vx += Math.sin(time * 0.9 + i * 1.5) * 0.018;
        n.vy += Math.cos(time * 0.9 + i * 1.5) * 0.018;

        const currentSpeed = Math.sqrt(n.vx * n.vx + n.vy * n.vy);

        if (currentSpeed > 1.15) {
          n.vx *= 0.95;
          n.vy *= 0.95;
        } else if (currentSpeed < 0.38) {
          const boostAngle = Math.atan2(n.vy, n.vx) || Math.random() * Math.PI * 2;
          n.vx += Math.cos(boostAngle) * 0.14;
          n.vy += Math.sin(boostAngle) * 0.14;
        }

        if (currentSpeed > 7.0) {
          n.vx = (n.vx / currentSpeed) * 7.0;
          n.vy = (n.vy / currentSpeed) * 7.0;
        }

        const pad = n.radius + 12;
        const cushionMargin = 50;
        if (n.x < pad + cushionMargin) {
          n.vx += (1 - (n.x - pad) / cushionMargin) * 0.12;
        } else if (n.x > width - pad - cushionMargin) {
          n.vx -= (1 - (width - pad - n.x) / cushionMargin) * 0.12;
        }
        if (n.y < pad + cushionMargin) {
          n.vy += (1 - (n.y - pad) / cushionMargin) * 0.12;
        } else if (n.y > height - pad - cushionMargin) {
          n.vy -= (1 - (height - pad - n.y) / cushionMargin) * 0.12;
        }

        n.x += n.vx;
        n.y += n.vy;

        if (n.x < pad) {
          n.x = pad;
          n.vx = Math.abs(n.vx) * 0.92;
          addWallRipple(0, n.y, true);
          spawnParticles(n.x, n.y, 5, '#d4d4d8');
        } else if (n.x > width - pad) {
          n.x = width - pad;
          n.vx = -Math.abs(n.vx) * 0.92;
          addWallRipple(width, n.y, true);
          spawnParticles(n.x, n.y, 5, '#d4d4d8');
        }

        if (n.y < pad) {
          n.y = pad;
          n.vy = Math.abs(n.vy) * 0.92;
          addWallRipple(n.x, 0, false);
          spawnParticles(n.x, n.y, 5, '#d4d4d8');
        } else if (n.y > height - pad) {
          n.y = height - pad;
          n.vy = -Math.abs(n.vy) * 0.92;
          addWallRipple(n.x, height, false);
          spawnParticles(n.x, n.y, 5, '#d4d4d8');
        }

        if (mouse.active) {
          const dx = n.x - mouse.x;
          const dy = n.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < n.radius + 80 && dist > 0) {
            n.isHovered = true;
            n.energy = 1.0;
            const force = mouse.isDown ? -6.0 : (1 - dist / (n.radius + 80)) * 5.0;
            n.vx += (dx / dist) * force;
            n.vy += (dy / dist) * force;

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(mouse.x, mouse.y);
            ctx.lineTo(n.x, n.y);
            ctx.strokeStyle = mouse.isDown ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = mouse.isDown ? 1.6 : 1.0;
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.restore();
          } else {
            n.isHovered = false;
          }
        } else {
          n.isHovered = false;
        }

        // Highlight & gentle landing cushion when the 3D character stands/lands on this bubble
        const charLand = typeof window !== 'undefined' ? window.__characterArenaLanding : null;
        if (charLand && charLand.active) {
          if (charLand.justLandedId === n.id) {
            n.energy = 1.0;
            n.vy += 0.55;
            spawnParticles(n.x, n.y - n.radius, 5, '#e4e4e7');
            charLand.justLandedId = null;
          } else if (charLand.currentNodeId === n.id && !charLand.isAirborne) {
            n.energy = Math.max(n.energy, 0.55);
            n.vx *= 0.96;
            n.vy *= 0.96;
          }
        }
      }

      // 6. Anti-Crowding & Collisions
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const n1 = nodes[i];
          const n2 = nodes[j];

          const dx = n2.x - n1.x;
          const dy = n2.y - n1.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const minDist = n1.radius + n2.radius + 14;

          const repelRange = Math.max(minDist * 2.8, 160);
          if (dist < repelRange) {
            const repelForce = (1 - dist / repelRange) * 0.16;
            const nx = dx / dist;
            const ny = dy / dist;
            n1.vx -= nx * repelForce;
            n1.vy -= ny * repelForce;
            n2.vx += nx * repelForce;
            n2.vy += ny * repelForce;
          }

          if (dist < minDist) {
            const overlap = 0.5 * (minDist - dist);
            const nx = dx / dist;
            const ny = dy / dist;

            n1.x -= nx * overlap;
            n1.y -= ny * overlap;
            n2.x += nx * overlap;
            n2.y += ny * overlap;

            n1.vx -= nx * 0.42;
            n1.vy -= ny * 0.42;
            n2.vx += nx * 0.42;
            n2.vy += ny * 0.42;

            if (Math.abs(n1.vx) > 0.8 || Math.abs(n2.vx) > 0.8) {
              spawnParticles((n1.x + n2.x) / 2, (n1.y + n2.y) / 2, 4, '#d4d4d8');
            }
          }
        }
      }

      // 7. Monochrome Synaptic Links
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const n1 = nodes[i];
          const n2 = nodes[j];

          const dx = n1.x - n2.x;
          const dy = n1.y - n2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 225) {
            const isHover = n1.isHovered || n2.isHovered || n1.energy > 0.2 || n2.energy > 0.2;
            const alpha = (1 - dist / 225) * (isHover ? 0.42 : 0.12);

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(n1.x, n1.y);
            ctx.lineTo(n2.x, n2.y);
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = isHover ? 1.35 : 0.8;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 8. Render Obsidian Skill Bubbles
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const currentRadius = n.isHovered ? n.radius * 1.14 : n.radius;

        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, currentRadius, 0, Math.PI * 2);

        const bgGrad = ctx.createRadialGradient(
          n.x - currentRadius * 0.3,
          n.y - currentRadius * 0.3,
          currentRadius * 0.1,
          n.x,
          n.y,
          currentRadius
        );

        if (n.isHovered || n.energy > 0.2) {
          bgGrad.addColorStop(0, '#222228');
          bgGrad.addColorStop(1, '#0d0d10');
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.shadowColor = 'rgba(255, 255, 255, 0.22)';
          ctx.shadowBlur = 18;
        } else {
          bgGrad.addColorStop(0, '#16161b');
          bgGrad.addColorStop(1, '#09090b');
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.lineWidth = 1.15;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
          ctx.shadowBlur = 10;
        }

        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        if (n.energy > 0.05) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(n.x, n.y, currentRadius + (1 - n.energy) * 18, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${n.energy * 0.45})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontPx = currentRadius < 40 ? 12 : currentRadius < 48 ? 13.5 : 15;
        ctx.font = `600 ${fontPx}px "Inter", system-ui, sans-serif`;
        ctx.fillStyle = n.isHovered || n.energy > 0.2 ? '#ffffff' : '#e4e4e7';
        ctx.fillText(n.name, n.x, n.y, currentRadius * 1.72);
        ctx.restore();
      }

      // Publish live bubble coordinates so ScrollCharacter can stand on & jump between bubbles
      if (typeof window !== 'undefined') {
        window.__skillArenaState = {
          nodes: nodes.map((n) => ({
            id: n.id,
            x: n.x,
            y: n.y,
            radius: n.radius
          }))
        };
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (typeof window !== 'undefined') {
        window.__skillArenaState = null;
      }
      resizeObserver.disconnect();
      if (canvas) {
        canvas.removeEventListener('mousemove', handleMouseMove);
        canvas.removeEventListener('mouseleave', handleMouseLeave);
        canvas.removeEventListener('mousedown', handleMouseDown);
        canvas.removeEventListener('mouseup', handleMouseUp);
        canvas.removeEventListener('touchstart', handleTouchStart);
        canvas.removeEventListener('touchmove', handleTouchMove);
      }
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [skills]);

  return (
    <div ref={containerRef} className="skills-arena-container">
      <canvas ref={canvasRef} className="skills-arena-canvas" />
    </div>
  );
}
