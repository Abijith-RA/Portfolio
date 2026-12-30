import { useState, useRef } from 'react';

export function use3DTiltCard(maxTilt = 4, translateZ = 6) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, isHovered: false });

  const cappedTilt = Math.min(maxTilt, 4.5);

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const mouseX = (e.clientX - rect.left) / rect.width - 0.5;
    const mouseY = (e.clientY - rect.top) / rect.height - 0.5;

    const rotateY = (mouseX * cappedTilt).toFixed(2);
    const rotateX = (-mouseY * cappedTilt).toFixed(2);

    setTilt({ rotateX, rotateY, isHovered: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, isHovered: false });
  };

  const transformStyle = tilt.isHovered
    ? `perspective(1200px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) translate3d(0, -3px, ${Math.min(translateZ, 6)}px)`
    : 'perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';

  const boxShadowStyle = tilt.isHovered
    ? '0 22px 45px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.16)'
    : '0 8px 24px rgba(0, 0, 0, 0.45)';

  return {
    cardRef,
    isHovered: tilt.isHovered,
    tiltProps: {
      ref: cardRef,
      onMouseMove: handleMouseMove,
      onMouseLeave: handleMouseLeave,
      style: {
        transform: transformStyle,
        WebkitTransform: transformStyle,
        boxShadow: boxShadowStyle,
        transition: tilt.isHovered
          ? 'transform 0.14s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease'
          : 'transform 0.4s ease-out, box-shadow 0.35s ease-out',
        willChange: 'transform'
      }
    }
  };
}
