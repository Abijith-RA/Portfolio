import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * True 3D rigged GLB character companion powered by Three.js + AnimationMixer:
 * - Restyled in titanium silver / brushed graphite / matte obsidian to fit the site theme.
 * - Walks along the moving navbar scroll line with real 3D skeletal Walking/Idle clips.
 * - Executes fast timed parabolic jumps (never stalling mid-air) onto Knowledge Path
 *   card containers and into the Skill Bubbles Arena where he stands on & hops between bubbles.
 */
export default function ScrollCharacter({ currentView = 'home' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (currentView !== 'home') {
      if (window.__characterArenaLanding) {
        window.__characterArenaLanding.active = false;
      }
      return;
    }

    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }
    } catch {
      // ignore
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    const fov = 34;
    const camZ = 18;
    const camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, camZ);

    // 3-Point Studio Obsidian Lighting so titanium & matte obsidian surfaces read crisply
    const hemiLight = new THREE.HemisphereLight(0xf4f4f5, 0x27272a, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(6, 9, 12);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe4e4e7, 2.4);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    // Root container positioned at character's feet in world coordinates
    const charRoot = new THREE.Group();
    scene.add(charRoot);

    // Subtle ground shadow disc beneath character feet
    const shadowGeo = new THREE.CircleGeometry(0.42, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.01;
    charRoot.add(shadowDisc);

    // Normalized model wrapper (scaled so model height == 1.0 unit with feet at y = 0)
    const modelPivot = new THREE.Group();
    charRoot.add(modelPivot);

    let mixer = null;
    const actions = {};
    let activeAction = null;
    let activeClipName = '';
    let isDisposed = false;

    const playClip = (name, duration = 0.22, timeScale = 1.0) => {
      const next = actions[name];
      if (!next) return;
      if (activeClipName === name) {
        next.timeScale = timeScale;
        return;
      }

      next.reset();
      next.setEffectiveTimeScale(timeScale);
      next.setEffectiveWeight(1);
      next.setLoop(THREE.LoopRepeat, Infinity);

      if (activeAction) {
        activeAction.crossFadeTo(next, duration, true);
      }
      next.play();
      activeAction = next;
      activeClipName = name;
    };

    const loader = new GLTFLoader();
    loader.load(
      '/models/companion.glb',
      (gltf) => {
        if (isDisposed) return;

        const model = gltf.scene;

        // Restyle humanoid Mixamo Xbot into sleek Titanium Silver + Matte Obsidian
        model.traverse((obj) => {
          if (obj.isMesh && obj.material) {
            const mat = obj.material.clone();
            const matName = (mat.name || '').toLowerCase();
            if (matName.includes('joint')) {
              mat.color.setHex(0x1f1f25);
              mat.metalness = 0.48;
              mat.roughness = 0.4;
            } else {
              mat.color.setHex(0xe4e4e7);
              mat.metalness = 0.36;
              mat.roughness = 0.32;
            }
            obj.material = mat;
          }
        });

        // Normalize model so height == 1.0 world unit and feet sit at y == 0
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const normScale = size.y > 0 ? 1.0 / size.y : 1.0;
        model.scale.setScalar(normScale);
        model.position.set(-center.x * normScale, -box.min.y * normScale, -center.z * normScale);
        modelPivot.add(model);

        mixer = new THREE.AnimationMixer(model);
        (gltf.animations || []).forEach((clip) => {
          actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
        });

        playClip('idle', 0.01, 1.0);
      },
      undefined,
      (err) => {
        console.warn('3D companion failed to load:', err);
      }
    );

    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      renderer.setSize(vw, vh, false);
    };
    window.addEventListener('resize', handleResize);

    // Choreography state
    const initVh = Math.max(1, window.innerHeight);
    const initDocH = Math.max(1, document.documentElement.scrollHeight - initVh);
    const initFrac = clamp(window.scrollY / initDocH, 0, 1);

    let rafId = null;
    let prevScrollY = window.scrollY;
    let walkSpeedSmooth = 0;

    // Unified timed jump transition (ensures jumps NEVER hang mid-air)
    const activeJump = {
      active: false,
      timer: 0,
      duration: 0.52,
      arcHeight: 86,
      fromX: 24,
      fromY: 62,
      fromHeightPx: 54,
      toZone: 'navbar',
      spin: false
    };

    let currentZone = 'navbar';

    const eduState = {
      currentIdx: 0
    };

    const bubbleHop = {
      initialized: false,
      phase: 'stand', // 'stand' | 'jump'
      timer: 0,
      fromId: null,
      toId: null,
      justLandedId: null
    };

    const cur = {
      px: clamp(initFrac * window.innerWidth, 24, window.innerWidth - 28),
      py: 62,
      heightPx: 54,
      yaw: 0.35,
      pitchX: 0,
      shadowOpacity: 0.16
    };

    const pickNextBubble = (nodes, currentId) => {
      if (!nodes || nodes.length === 0) return null;
      if (nodes.length === 1) return nodes[0];
      const current = nodes.find((n) => n.id === currentId);
      const candidates = nodes.filter((n) => n.id !== currentId);
      if (current) {
        const sorted = [...candidates].sort((a, b) => {
          const da = Math.hypot(a.x - current.x, a.y - current.y);
          const db = Math.hypot(b.x - current.x, b.y - current.y);
          return Math.abs(da - 210) - Math.abs(db - 210);
        });
        const pool = sorted.slice(0, Math.min(3, sorted.length));
        return pool[Math.floor(Math.random() * pool.length)];
      }
      return candidates[Math.floor(Math.random() * candidates.length)];
    };

    const startTimedJump = (toZone, duration = 0.52, arcHeight = 88, spin = false) => {
      activeJump.active = true;
      activeJump.timer = 0;
      activeJump.duration = duration;
      activeJump.arcHeight = arcHeight;
      activeJump.fromX = cur.px;
      activeJump.fromY = cur.py;
      activeJump.fromHeightPx = cur.heightPx;
      activeJump.toZone = toZone;
      activeJump.spin = spin;
    };

    const computeDestination = (dt, scrollDelta) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
      const scrollFrac = clamp(scrollY / docHeight, 0, 1);

      const navEl = document.querySelector('.navbar-header');
      const navRect = navEl ? navEl.getBoundingClientRect() : { bottom: 64, height: 64 };
      const navHeightPx = clamp((navRect.height || 64) - 12, 42, 54);
      const navTrackX = clamp(scrollFrac * vw, 28, vw - 28);
      const navFootY = navRect.bottom - 2;
      const safeMinY = navRect.bottom + 112;
      const safeMaxY = vh - 18;

      const eduEl = document.getElementById('education');
      const skillsEl = document.getElementById('skills');
      const arenaEl = document.querySelector('#skills .skills-arena-container');

      let desiredZone = 'navbar';
      let dest = {
        px: navTrackX,
        py: navFootY,
        heightPx: navHeightPx,
        yaw: walkSpeedSmooth > 0.08 ? (scrollDelta >= -0.2 ? 1.25 : -1.25) : 0.3,
        pitchX: 0,
        clip: walkSpeedSmooth > 0.35 ? 'run' : walkSpeedSmooth > 0.08 ? 'walk' : 'idle',
        clipSpeed: walkSpeedSmooth > 0.08 ? clamp(1.0 + walkSpeedSmooth * 0.9, 1.0, 1.8) : 1.0,
        shadowOpacity: 0.16,
        lockTight: false
      };

      // Check Skill Bubbles Arena (#skills)
      let inSkills = false;
      if (skillsEl && arenaEl) {
        const arenaRect = arenaEl.getBoundingClientRect();
        if (arenaRect.top <= vh * 0.72 && arenaRect.bottom >= vh * 0.24) {
          const arenaNodes = window.__skillArenaState?.nodes || [];
          if (arenaNodes.length > 0) {
            inSkills = true;
            desiredZone = 'skills';

            if (!bubbleHop.initialized || !arenaNodes.some((n) => n.id === bubbleHop.toId)) {
              const cx = arenaRect.width / 2;
              const cy = arenaRect.height / 2;
              const starter = [...arenaNodes].sort(
                (a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)
              )[0];
              bubbleHop.initialized = true;
              bubbleHop.phase = 'stand';
              bubbleHop.timer = 0;
              bubbleHop.fromId = starter.id;
              bubbleHop.toId = starter.id;
              bubbleHop.justLandedId = starter.id;
            }

            const targetBubble = arenaNodes.find((n) => n.id === bubbleHop.toId) || arenaNodes[0];
            const standX = clamp(arenaRect.left + targetBubble.x, 40, vw - 40);
            const standY = clamp(arenaRect.top + targetBubble.y - targetBubble.radius + 3, safeMinY, safeMaxY);

            if (currentZone === 'skills' && !activeJump.active) {
              bubbleHop.timer += dt;
              const standDuration = 1.5;
              const jumpDuration = 0.65;

              if (bubbleHop.phase === 'stand') {
                if (bubbleHop.timer >= standDuration) {
                  const next = pickNextBubble(arenaNodes, bubbleHop.toId);
                  if (next && next.id !== bubbleHop.toId) {
                    bubbleHop.fromId = bubbleHop.toId;
                    bubbleHop.toId = next.id;
                    bubbleHop.phase = 'jump';
                    bubbleHop.timer = 0;
                  } else {
                    bubbleHop.timer = 0;
                  }
                }

                const justLanded = bubbleHop.justLandedId;
                bubbleHop.justLandedId = null;

                window.__characterArenaLanding = {
                  active: true,
                  currentNodeId: targetBubble.id,
                  isAirborne: false,
                  justLandedId: justLanded
                };

                dest = {
                  px: standX,
                  py: standY,
                  heightPx: 98,
                  yaw: 0.25,
                  pitchX: 0,
                  clip: 'idle',
                  clipSpeed: 1.0,
                  shadowOpacity: 0.18,
                  lockTight: true
                };
              } else {
                const fromBubble = arenaNodes.find((n) => n.id === bubbleHop.fromId) || targetBubble;
                const fromX = clamp(arenaRect.left + fromBubble.x, 40, vw - 40);
                const fromY = clamp(arenaRect.top + fromBubble.y - fromBubble.radius + 3, safeMinY, safeMaxY);
                const rawT = clamp(bubbleHop.timer / jumpDuration, 0, 1);
                const jT = easeInOut(rawT);
                const arc = Math.sin(rawT * Math.PI) * 76;
                const dir = standX >= fromX ? 1 : -1;

                if (rawT >= 1) {
                  bubbleHop.phase = 'stand';
                  bubbleHop.timer = 0;
                  bubbleHop.justLandedId = targetBubble.id;
                }

                window.__characterArenaLanding = {
                  active: true,
                  currentNodeId: targetBubble.id,
                  isAirborne: true,
                  justLandedId: null
                };

                dest = {
                  px: clamp(lerp(fromX, standX, jT), 36, vw - 36),
                  py: clamp(lerp(fromY, standY, jT) - arc, safeMinY, safeMaxY),
                  heightPx: 98,
                  yaw: dir * 0.85,
                  pitchX: Math.sin(rawT * Math.PI) * 0.28,
                  clip: 'run',
                  clipSpeed: 1.6,
                  shadowOpacity: lerp(0.18, 0.05, Math.sin(rawT * Math.PI)),
                  lockTight: true
                };
              }
            } else {
              window.__characterArenaLanding = {
                active: true,
                currentNodeId: targetBubble.id,
                isAirborne: true,
                justLandedId: null
              };
              dest = {
                px: standX,
                py: standY,
                heightPx: 98,
                yaw: standX >= cur.px ? 0.65 : -0.65,
                pitchX: 0,
                clip: 'idle',
                clipSpeed: 1.0,
                shadowOpacity: 0.18,
                lockTight: false
              };
            }
          }
        }
      }

      if (!inSkills) {
        bubbleHop.initialized = false;
        if (window.__characterArenaLanding) {
          window.__characterArenaLanding.active = false;
        }
      }

      // Check Knowledge Path (#education) — Stand strictly on visible card top borders & jump between containers
      if (!inSkills && eduEl) {
        const cardEls = Array.from(eduEl.querySelectorAll('.roadmap-card'));
        if (cardEls.length > 0) {
          const cards = cardEls.map((el, idx) => {
            const r = el.getBoundingClientRect();
            const standX =
              vw >= 900
                ? idx % 2 === 0
                  ? r.right - Math.min(82, r.width * 0.22)
                  : r.left + Math.min(82, r.width * 0.22)
                : r.right - Math.min(64, r.width * 0.2);

            return {
              x: clamp(standX, 40, vw - 40),
              y: r.top + 2,
              top: r.top,
              bottom: r.bottom
            };
          });

          // Pick the first card whose top border is visibly below the navbar (no floating in empty air)
          const visibleTopIdx = cards.findIndex((c) => c.top >= safeMinY && c.top <= vh * 0.8);

          if (visibleTopIdx !== -1) {
            desiredZone = 'education';
            const targetIdx = visibleTopIdx;

            if (currentZone === 'education' && targetIdx !== eduState.currentIdx) {
              eduState.currentIdx = targetIdx;
              startTimedJump('education', 0.48, 72, false);
            } else if (currentZone !== 'education') {
              eduState.currentIdx = targetIdx;
            }

            window.dispatchEvent(new CustomEvent('portfolio:roadmap-step', { detail: { index: eduState.currentIdx } }));
            const activeCard = cards[eduState.currentIdx];

            dest = {
              px: activeCard.x,
              py: activeCard.y,
              heightPx: 102,
              yaw: eduState.currentIdx % 2 === 0 ? 0.35 : -0.35,
              pitchX: 0,
              clip: 'idle',
              clipSpeed: 1.0,
              shadowOpacity: 0.18,
              lockTight: true
            };
          }
        }
      }

      // Trigger timed transition leap when switching zones (navbar <-> education <-> skills)
      if (desiredZone !== currentZone) {
        currentZone = desiredZone;
        const bigSpin = desiredZone !== 'navbar';
        startTimedJump(desiredZone, 0.54, desiredZone === 'navbar' ? 68 : 96, bigSpin);
      }

      return dest;
    };

    let lastTimestamp = performance.now();

    const tick = (now) => {
      const dt = clamp((now - lastTimestamp) / 1000, 0.001, 0.05);
      lastTimestamp = now;

      const scrollY = window.scrollY;
      const scrollDelta = scrollY - prevScrollY;
      prevScrollY = scrollY;

      const rawSpeed = clamp(Math.abs(scrollDelta) * 0.055, 0, 1);
      walkSpeedSmooth = lerp(walkSpeedSmooth, rawSpeed, 0.16);

      const dest = computeDestination(dt, scrollDelta);

      if (activeJump.active) {
        activeJump.timer += dt;
        const rawT = clamp(activeJump.timer / activeJump.duration, 0, 1);
        const jT = easeInOut(rawT);
        const arc = Math.sin(rawT * Math.PI) * activeJump.arcHeight;
        const nextH = lerp(activeJump.fromHeightPx, dest.heightPx, jT);
        const minJumpY = currentZone === 'navbar' ? nextH + 6 : Math.max(nextH + 8, dest.py - activeJump.arcHeight);

        cur.px = clamp(lerp(activeJump.fromX, dest.px, jT), 28, window.innerWidth - 28);
        cur.py = clamp(lerp(activeJump.fromY, dest.py, jT) - arc, nextH + 6, Math.max(minJumpY, window.innerHeight - 16));
        cur.heightPx = nextH;
        cur.yaw = dest.yaw + (activeJump.spin ? jT * Math.PI * 2 : 0);
        cur.pitchX = Math.sin(rawT * Math.PI) * 0.28;
        cur.shadowOpacity = lerp(0.16, 0.04, Math.sin(rawT * Math.PI));

        playClip('run', 0.1, 1.65);

        if (rawT >= 1) {
          activeJump.active = false;
          if (currentZone === 'skills' && window.__characterArenaLanding) {
            window.__characterArenaLanding.justLandedId = bubbleHop.toId;
          }
        }
      } else {
        const smooth = dest.lockTight ? 0.36 : 0.2;
        cur.px = lerp(cur.px, dest.px, smooth);
        cur.py = lerp(cur.py, dest.py, smooth);
        cur.heightPx = lerp(cur.heightPx, dest.heightPx, 0.18);
        cur.yaw = lerp(cur.yaw, dest.yaw, 0.14);
        cur.pitchX = lerp(cur.pitchX, dest.pitchX || 0, 0.18);
        cur.shadowOpacity = lerp(cur.shadowOpacity, dest.shadowOpacity, 0.16);

        playClip(dest.clip, 0.18, dest.clipSpeed);
      }

      if (mixer) {
        mixer.update(dt);
      }

      // Map screen pixel coords (cur.px, cur.py) and desired pixel height into Three.js world space
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const visibleHeight = 2 * Math.tan((fov * Math.PI) / 360) * camZ;
      const visibleWidth = visibleHeight * (vw / Math.max(1, vh));
      const worldPerPx = visibleHeight / Math.max(1, vh);

      const worldX = ((cur.px / Math.max(1, vw)) - 0.5) * visibleWidth;
      const worldY = (0.5 - (cur.py / Math.max(1, vh))) * visibleHeight;

      charRoot.position.set(worldX, worldY, 0);
      charRoot.scale.setScalar(cur.heightPx * worldPerPx);
      modelPivot.rotation.y = cur.yaw;
      modelPivot.rotation.x = cur.pitchX;
      shadowMat.opacity = cur.shadowOpacity;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (window.__characterArenaLanding) {
        window.__characterArenaLanding.active = false;
      }
    };
  }, [currentView]);

  if (currentView !== 'home') {
    return null;
  }

  return <canvas ref={canvasRef} className="scroll-character-canvas" aria-hidden="true" />;
}
