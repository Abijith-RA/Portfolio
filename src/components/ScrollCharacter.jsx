import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function damp(a, b, lambda, dt) {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}

function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Converts a normalized (height=1.0, feet at y=0, facing +Z) A-pose character Mesh
 * into an articulated Three.js SkinnedMesh with hips, spine, head, upper/lower arms, and thighs/knees.
 */
function rigAPoseMeshToSkinned(srcMesh) {
  const geo = srcMesh.geometry.clone();
  const posAttr = geo.attributes.position;
  const count = posAttr.count;

  const skinIndices = new Uint16Array(count * 4);
  const skinWeights = new Float32Array(count * 4);

  // Normalized coordinates (feet y=0, knee y=0.16, hips y=0.32, shoulders y=0.58, elbow |x|=0.21, head y=0.66)
  for (let i = 0; i < count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);

    let b0 = 0;
    let b1 = 1;
    let w0 = 1;
    let w1 = 0;

    const absX = Math.abs(x);
    const torsoHalfW = y > 0.48 ? 0.112 : 0.128;

    if (y >= 0.64) {
      // Head & neck blend (spine=1 -> head=2)
      const t = smoothstep(0.64, 0.70, y);
      b0 = 1;
      b1 = 2;
      w0 = 1 - t;
      w1 = t;
    } else if (y >= 0.24 && absX > torsoHalfW) {
      // Arms: spine=1 -> arm=3/4 -> forearm=7/8 across shoulder & elbow (|x|≈0.21)
      const upperArmBone = x < 0 ? 3 : 4;
      const forearmBone = x < 0 ? 7 : 8;
      if (absX < 0.185) {
        const t = smoothstep(torsoHalfW, torsoHalfW + 0.045, absX);
        b0 = 1;
        b1 = upperArmBone;
        w0 = 1 - t;
        w1 = t;
      } else {
        const t = smoothstep(0.185, 0.235, absX);
        b0 = upperArmBone;
        b1 = forearmBone;
        w0 = 1 - t;
        w1 = t;
      }
    } else if (y <= 0.34 && absX <= 0.145) {
      // Legs: hips=0 -> thigh=5/6 -> knee/shin=9/10 across hip & knee (y≈0.16)
      const thighBone = x < 0 ? 5 : 6;
      const kneeBone = x < 0 ? 9 : 10;
      if (y > 0.195) {
        const t = smoothstep(0.34, 0.26, y);
        b0 = 0;
        b1 = thighBone;
        w0 = 1 - t;
        w1 = t;
      } else {
        const t = smoothstep(0.195, 0.125, y);
        b0 = thighBone;
        b1 = kneeBone;
        w0 = 1 - t;
        w1 = t;
      }
    } else {
      // Torso (hips=0 -> spine=1)
      const t = smoothstep(0.32, 0.48, y);
      b0 = 0;
      b1 = 1;
      w0 = 1 - t;
      w1 = t;
    }

    const base = i * 4;
    skinIndices[base] = b0;
    skinIndices[base + 1] = b1;
    skinWeights[base] = w0;
    skinWeights[base + 1] = w1;
  }

  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  // Build hierarchical bone rig matching normalized coordinates
  const hips = new THREE.Bone();
  hips.position.set(0, 0.32, 0);

  const spine = new THREE.Bone();
  spine.position.set(0, 0.16, 0); // world y = 0.48
  hips.add(spine);

  const head = new THREE.Bone();
  head.position.set(0, 0.18, 0); // world y = 0.66
  spine.add(head);

  const leftArm = new THREE.Bone();
  leftArm.position.set(-0.115, 0.10, 0); // world (-0.115, 0.58, 0)
  spine.add(leftArm);

  const rightArm = new THREE.Bone();
  rightArm.position.set(0.115, 0.10, 0); // world (+0.115, 0.58, 0)
  spine.add(rightArm);

  const leftForearm = new THREE.Bone();
  leftForearm.position.set(-0.095, -0.13, 0); // world (-0.21, 0.45, 0)
  leftArm.add(leftForearm);

  const rightForearm = new THREE.Bone();
  rightForearm.position.set(0.095, -0.13, 0); // world (+0.21, 0.45, 0)
  rightArm.add(rightForearm);

  const leftLeg = new THREE.Bone();
  leftLeg.position.set(-0.055, 0, 0); // world (-0.055, 0.32, 0)
  hips.add(leftLeg);

  const rightLeg = new THREE.Bone();
  rightLeg.position.set(0.055, 0, 0); // world (+0.055, 0.32, 0)
  hips.add(rightLeg);

  const leftKnee = new THREE.Bone();
  leftKnee.position.set(0, -0.16, 0); // world (-0.055, 0.16, 0)
  leftLeg.add(leftKnee);

  const rightKnee = new THREE.Bone();
  rightKnee.position.set(0, -0.16, 0); // world (+0.055, 0.16, 0)
  rightLeg.add(rightKnee);

  const bones = [
    hips,
    spine,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftForearm,
    rightForearm,
    leftKnee,
    rightKnee
  ];
  const skeleton = new THREE.Skeleton(bones);

  const mat = srcMesh.material ? srcMesh.material.clone() : new THREE.MeshStandardMaterial({ color: 0xffffff });
  if (mat.roughness !== undefined) mat.roughness = Math.min(0.85, Math.max(0.35, mat.roughness));
  if (mat.metalness !== undefined) mat.metalness = Math.min(0.25, mat.metalness);

  const skinnedMesh = new THREE.SkinnedMesh(geo, mat);
  skinnedMesh.add(hips);
  skinnedMesh.bind(skeleton);

  return {
    skinnedMesh,
    bones: {
      hips,
      spine,
      head,
      leftArm,
      rightArm,
      leftForearm,
      rightForearm,
      leftLeg,
      rightLeg,
      leftKnee,
      rightKnee
    }
  };
}

/**
 * Scroll-choreographed 3D companion using the user's custom TRELLIS GLB character:
 * - Preserves full original PBR textures & likeness (curly hair, beard, glasses, hoodie, sneakers).
 * - Walks along the navbar scroll line with articulated 3D legs & arms.
 * - Executes timed 3D jumps onto Knowledge Path card containers and between Skill Arena bubbles.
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

    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'default'
      });
    } catch {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: false,
          failIfMajorPerformanceCaveat: false
        });
      } catch (err) {
        console.warn('WebGL unavailable on this device:', err);
        return;
      }
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    const scene = new THREE.Scene();
    const fov = 34;
    const camZ = 18;
    const camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, camZ);

    // Balanced studio lighting + silver backlight rim so matte black hoodie pops against #050505
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3f3f46, 1.5);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(5, 8, 12);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf4f4f5, 2.1);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);

    const charRoot = new THREE.Group();
    scene.add(charRoot);

    const shadowGeo = new THREE.CircleGeometry(0.38, 24);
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

    const modelPivot = new THREE.Group();
    charRoot.add(modelPivot);

    let rigBones = null;
    let isDisposed = false;

    const baseUrl = import.meta.env.BASE_URL || '/';
    const loader = new GLTFLoader();
    loader.load(
      `${baseUrl}models/companion.glb?v=3`,
      (gltf) => {
        if (isDisposed) return;

        const rawModel = gltf.scene;
        rawModel.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(rawModel);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const normScale = size.y > 0 ? 1.0 / size.y : 1.0;

        let targetMesh = null;
        rawModel.traverse((obj) => {
          if (obj.isMesh && !targetMesh) {
            targetMesh = obj;
          }
        });

        if (targetMesh) {
          // Bake normalization into cloned geometry so feet sit at y=0 and total height=1.0
          const bakedMesh = targetMesh.clone();
          bakedMesh.geometry = targetMesh.geometry.clone();
          bakedMesh.geometry.applyMatrix4(targetMesh.matrixWorld);
          bakedMesh.geometry.translate(-center.x, -box.min.y, -center.z);
          bakedMesh.geometry.scale(normScale, normScale, normScale);
          bakedMesh.geometry.computeVertexNormals();

          const { skinnedMesh, bones } = rigAPoseMeshToSkinned(bakedMesh);
          rigBones = bones;
          modelPivot.add(skinnedMesh);
        } else {
          rawModel.scale.setScalar(normScale);
          rawModel.position.set(-center.x * normScale, -box.min.y * normScale, -center.z * normScale);
          modelPivot.add(rawModel);
        }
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

    const initVh = Math.max(1, window.innerHeight);
    const initDocH = Math.max(1, document.documentElement.scrollHeight - initVh);
    const initFrac = clamp(window.scrollY / initDocH, 0, 1);

    let rafId = null;
    let time = 0;
    let prevScrollY = window.scrollY;
    let walkPhase = 0;
    let walkSpeedSmooth = 0;
    let scrollImpulse = 0;
    let scrollGraceTimer = 0;
    let runDir = 1;
    let squashY = 1;
    let squashVel = 0;

    const triggerSquash = (compression = 0.84) => {
      squashY = Math.min(squashY, compression);
      squashVel = 1.6;
    };

    const activeJump = {
      active: false,
      timer: 0,
      duration: 0.52,
      arcHeight: 86,
      fromX: 28,
      fromY: 62,
      fromHeightPx: 54,
      fromYaw: 0.25,
      toZone: 'navbar',
      spin: false
    };

    let currentZone = 'navbar';
    let isReturningToTop = false;
    let upwardAccum = 0;
    let downwardAccum = 0;

    const handleReturnTop = () => {
      isReturningToTop = true;
      upwardAccum = 0;
      downwardAccum = 0;
    };
    window.addEventListener('portfolio:return-top', handleReturnTop);

    const eduState = {
      currentIdx: 0
    };

    const expState = {
      currentIdx: 0
    };

    const projState = {
      stepIdx: 0,
      timer: 0
    };

    const bubbleHop = {
      initialized: false,
      phase: 'stand',
      timer: 0,
      fromId: null,
      toId: null,
      justLandedId: null
    };

    const cur = {
      px: clamp(initFrac * window.innerWidth, 28, window.innerWidth - 28),
      py: 62,
      heightPx: 54,
      yaw: 0.24,
      pitchX: 0,
      jumpBlend: 0,
      sitBlend: 0,
      sitTypeBlend: 0,
      sitWaveBlend: 0,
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
      activeJump.fromYaw = cur.yaw;
      activeJump.toZone = toZone;
      activeJump.spin = spin;
      squashY = 1.08;
      squashVel = -0.4;
    };

    const computeDestination = (dt) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - vh);
      const scrollFrac = clamp(scrollY / docHeight, 0, 1);

      const navEl = document.querySelector('.navbar-header');
      const navRect = navEl ? navEl.getBoundingClientRect() : { bottom: 64, height: 64 };
      const navHeightPx = clamp((navRect.height || 64) - 10, 44, 56);
      const navTrackX = clamp(scrollFrac * vw, 28, vw - 28);
      const navFootY = navRect.bottom - 2;
      const safeMinY = navRect.bottom + 112;
      const safeMaxY = vh - 18;

      const eduEl = document.getElementById('education');
      const expEl = document.getElementById('experience');
      const projEl = document.getElementById('projects');
      const skillsEl = document.getElementById('skills');
      const footerSeatEl =
        document.querySelector('#contact .footer-sit-anchor') ||
        document.querySelector('#contact .footer-horizon-heading');
      const arenaEl = document.querySelector('#skills .skills-arena-container');

      const distToTrack = navTrackX - cur.px;
      const isMovingOnNav = walkSpeedSmooth > 0.08 || Math.abs(distToTrack) > 5;
      const navYaw = isMovingOnNav
        ? (Math.abs(distToTrack) > 5 ? (distToTrack >= 0 ? 1.08 : -1.08) : runDir * 1.08)
        : 0.24;

      let desiredZone = 'navbar';
      let dest = {
        px: navTrackX,
        py: navFootY,
        heightPx: navHeightPx,
        yaw: navYaw,
        pitchX: 0,
        jumpBlend: 0,
        shadowOpacity: 0.16,
        lockTight: false
      };

      // 1. Check Skill Bubbles Arena (#skills) — Jump only once container reaches close below navbar
      let inSkills = false;
      if (!isReturningToTop && skillsEl && arenaEl) {
        const arenaRect = arenaEl.getBoundingClientRect();
        const skillsTriggerTop = currentZone === 'skills' ? vh * 0.68 : vh * 0.38;
        const skillsMinBottom = currentZone === 'skills' ? vh * 0.24 : vh * 0.45;
        if (arenaRect.top <= skillsTriggerTop && arenaRect.bottom >= skillsMinBottom) {
          const arenaNodes = window.__skillArenaState?.nodes || [];
          // Only consider bubbles whose top rim sits comfortably below the navbar & inside viewport
          const safeSkillNodes = arenaNodes.filter((n) => {
            const topY = arenaRect.top + n.y - n.radius + 2;
            return topY >= safeMinY + 6 && topY <= safeMaxY - 10;
          });

          // Allow slight 12px hysteresis for the currently-occupied bubble so gentle float doesn't flicker
          const currentActiveNode = arenaNodes.find((n) => {
            if (n.id !== bubbleHop.toId) return false;
            const topY = arenaRect.top + n.y - n.radius + 2;
            return topY >= safeMinY - 12 && topY <= safeMaxY - 6;
          });

          const candidateNodes = safeSkillNodes.length > 0
            ? safeSkillNodes
            : currentActiveNode
              ? [currentActiveNode]
              : [];

          if (candidateNodes.length > 0) {
            inSkills = true;
            desiredZone = 'skills';

            const hasValidTarget = candidateNodes.some((n) => n.id === bubbleHop.toId);
            if (!bubbleHop.initialized || !hasValidTarget) {
              const cx = arenaRect.width / 2;
              const cy = arenaRect.height / 2;
              const starter = [...candidateNodes].sort(
                (a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)
              )[0];
              if (!bubbleHop.initialized) {
                bubbleHop.initialized = true;
                bubbleHop.phase = 'stand';
                bubbleHop.timer = 0;
                bubbleHop.fromId = starter.id;
                bubbleHop.toId = starter.id;
                bubbleHop.justLandedId = starter.id;
              } else {
                // Current bubble moved out of safe bounds -> leap cleanly from actual current position to a safe visible bubble
                bubbleHop.fromId = starter.id;
                bubbleHop.toId = starter.id;
                bubbleHop.phase = 'stand';
                bubbleHop.timer = 0;
                startTimedJump('skills', 0.72, 72, false);
              }
            }

            const targetBubble = candidateNodes.find((n) => n.id === bubbleHop.toId) || candidateNodes[0];
            const standX = clamp(arenaRect.left + targetBubble.x, 40, vw - 40);
            const standY = arenaRect.top + targetBubble.y - targetBubble.radius + 2;

            if (currentZone === 'skills' && !activeJump.active) {
              bubbleHop.timer += dt;
              const standDuration = 2.1;
              const jumpDuration = 0.92;

              if (bubbleHop.phase === 'stand') {
                if (bubbleHop.timer >= standDuration) {
                  const next = pickNextBubble(safeSkillNodes.length > 0 ? safeSkillNodes : candidateNodes, bubbleHop.toId);
                  if (next && next.id !== bubbleHop.toId) {
                    bubbleHop.fromId = bubbleHop.toId;
                    bubbleHop.toId = next.id;
                    bubbleHop.phase = 'jump';
                    bubbleHop.timer = 0;
                    squashY = 1.07;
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
                  yaw: 0.2,
                  pitchX: 0,
                  jumpBlend: 0,
                  shadowOpacity: 0.18,
                  lockTight: true
                };
              } else {
                const fromBubble = arenaNodes.find((n) => n.id === bubbleHop.fromId) || targetBubble;
                const fromX = clamp(arenaRect.left + fromBubble.x, 40, vw - 40);
                const fromY = arenaRect.top + fromBubble.y - fromBubble.radius + 2;
                const rawT = clamp(bubbleHop.timer / jumpDuration, 0, 1);
                const jT = easeInOutSine(rawT);
                const hopDist = Math.hypot(standX - fromX, standY - fromY);
                const parabola = 4 * rawT * (1 - rawT);
                const arc = parabola * clamp(62 + hopDist * 0.1, 66, 102);
                const dir = standX >= fromX ? 1 : -1;

                if (rawT >= 1) {
                  bubbleHop.phase = 'stand';
                  bubbleHop.timer = 0;
                  bubbleHop.justLandedId = targetBubble.id;
                  triggerSquash(0.84);
                }

                window.__characterArenaLanding = {
                  active: true,
                  currentNodeId: targetBubble.id,
                  isAirborne: true,
                  justLandedId: null
                };

                dest = {
                  px: clamp(lerp(fromX, standX, jT), 36, vw - 36),
                  py: clamp(lerp(fromY, standY, jT) - arc, navRect.bottom + 98, safeMaxY),
                  heightPx: 98,
                  yaw: dir * 0.72,
                  pitchX: lerp(0.18, -0.14, rawT) * parabola,
                  jumpBlend: Math.pow(parabola, 0.75),
                  shadowOpacity: lerp(0.18, 0.05, parabola),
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
                yaw: standX >= cur.px ? 0.55 : -0.55,
                pitchX: 0,
                jumpBlend: 0,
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

      // 1b. Check What I've Built (#projects) — Hop across visible cards then stay on All Projects button
      let inProjects = false;
      if (!isReturningToTop && !inSkills && projEl) {
        const cardEls = Array.from(projEl.querySelectorAll('.project-simple-card'));
        const allBtn = projEl.querySelector('.projects-side-btn');
        if (cardEls.length > 0) {
          const cardStops = cardEls
            .map((el) => {
              const r = el.getBoundingClientRect();
              return {
                x: clamp(r.left + r.width * 0.5, 44, vw - 44),
                y: r.top + 2,
                top: r.top,
                heightPx: 96,
                yaw: 0.22
              };
            })
            .filter((s) => s.top >= safeMinY - 12 && s.top <= safeMaxY - 24);

          const firstCardTop = cardEls[0].getBoundingClientRect().top;
          const projMaxTop = currentZone === 'projects' ? vh * 0.72 : vh * 0.54;

          if (cardStops.length > 0 && firstCardTop >= safeMinY - 12 && firstCardTop <= projMaxTop) {
            const stops = [...cardStops];
            if (allBtn) {
              const br = allBtn.getBoundingClientRect();
              if (br.top >= navRect.bottom + 88 && br.top <= safeMaxY - 24) {
                stops.push({
                  x: clamp(br.left + br.width * 0.5, 44, vw - 44),
                  y: br.top + 2,
                  top: br.top,
                  heightPx: 88,
                  yaw: -0.22
                });
              }
            }

            inProjects = true;
            desiredZone = 'projects';

            if (currentZone !== 'projects') {
              projState.stepIdx = 0;
              projState.timer = 0;
            } else {
              projState.stepIdx = clamp(projState.stepIdx, 0, stops.length - 1);
              if (!activeJump.active && projState.stepIdx < stops.length - 1) {
                projState.timer += dt;
                if (projState.timer >= 0.95) {
                  projState.stepIdx += 1;
                  projState.timer = 0;
                  startTimedJump('projects', 0.74, 76, false);
                }
              }
            }

            const activeStop = stops[clamp(projState.stepIdx, 0, stops.length - 1)];
            dest = {
              px: activeStop.x,
              py: activeStop.y,
              heightPx: activeStop.heightPx,
              yaw: activeStop.yaw,
              pitchX: 0,
              jumpBlend: 0,
              shadowOpacity: 0.18,
              lockTight: true
            };
          }
        }
      }

      if (!inProjects) {
        projState.stepIdx = 0;
        projState.timer = 0;
      }

      // 2. Check Experience (#experience) — Leap onto each company's empty workstation seat & code
      let inExperience = false;
      if (!isReturningToTop && !inSkills && !inProjects && expEl) {
        const seatEls = Array.from(expEl.querySelectorAll('.exp-seat-anchor'));
        if (seatEls.length > 0) {
          const seats = seatEls.map((el) => {
            const r = el.getBoundingClientRect();
            return {
              x: clamp(r.left, 44, vw - 44),
              y: r.top,
              top: r.top
            };
          });

          const leavingSkillsDownward =
            currentZone === 'skills' && (!arenaEl || arenaEl.getBoundingClientRect().top < 0);
          const expMaxTop =
            currentZone === 'experience' || leavingSkillsDownward ? safeMaxY - 8 : vh * 0.62;
          const visibleSeatIdx = seats.findIndex((s) => s.top >= safeMinY - 12 && s.top <= expMaxTop);

          if (visibleSeatIdx !== -1) {
            inExperience = true;
            desiredZone = 'experience';
            const targetIdx = visibleSeatIdx;

            if (currentZone === 'experience' && !activeJump.active && targetIdx !== expState.currentIdx) {
              expState.currentIdx += Math.sign(targetIdx - expState.currentIdx);
              startTimedJump('experience', 0.76, 74, false);
            } else if (currentZone !== 'experience') {
              expState.currentIdx = targetIdx;
            }

            const activeSeat = seats[expState.currentIdx];
            window.dispatchEvent(
              new CustomEvent('portfolio:experience-seat', {
                detail: { index: activeJump.active ? -1 : expState.currentIdx }
              })
            );

            dest = {
              px: activeSeat.x,
              py: activeSeat.y,
              heightPx: 88,
              yaw: 1.15,
              pitchX: 0,
              jumpBlend: 0,
              shadowOpacity: 0.14,
              lockTight: true
            };
          }
        }
      }

      if (!inExperience) {
        window.dispatchEvent(new CustomEvent('portfolio:experience-seat', { detail: { index: -1 } }));
      }

      // 3. Check Footer Horizon Seat (#contact) BEFORE Knowledge Path when scrolled near the bottom
      let inFooter = false;
      if (!isReturningToTop && !inSkills && !inProjects && !inExperience && footerSeatEl) {
        const sr = footerSeatEl.getBoundingClientRect();
        const footerMaxY = currentZone === 'footer' ? safeMaxY - 8 : vh * 0.92;
        if (sr.bottom >= safeMinY - 12 && (sr.bottom <= footerMaxY || scrollFrac >= 0.90)) {
          inFooter = true;
          desiredZone = 'footer';
          dest = {
            px: clamp(sr.left, 44, vw - 44),
            py: clamp(sr.bottom + 2, safeMinY, safeMaxY - 4),
            heightPx: 96,
            yaw: vw <= 767 ? 0.12 : -0.22,
            pitchX: 0,
            jumpBlend: 0,
            shadowOpacity: 0.15,
            lockTight: true
          };
        }
      }

      // 4. Check Knowledge Path (#education) — Stand near the graduation node on each card, jump only when reached
      if (!isReturningToTop && !inSkills && !inProjects && !inExperience && !inFooter && eduEl) {
        const cardEls = Array.from(eduEl.querySelectorAll('.roadmap-card'));
        const headingEl = eduEl.querySelector('.section-title');
        const headingRect = headingEl ? headingEl.getBoundingClientRect() : null;

        if (cardEls.length > 0) {
          const cards = cardEls.map((el, idx) => {
            const r = el.getBoundingClientRect();
            let standX =
              vw >= 900
                ? idx % 2 === 0
                  ? r.right - Math.min(72, r.width * 0.2)
                  : r.left + Math.min(72, r.width * 0.2)
                : r.right - Math.min(64, r.width * 0.2);

            // Prevent overlapping the centered "Knowledge Path" heading on narrow screens
            if (idx === 0 && headingRect && headingRect.bottom > r.top - 96) {
              standX = Math.min(standX, headingRect.left - 34);
            }

            return {
              x: clamp(standX, 44, vw - 44),
              y: r.top + 2,
              top: r.top,
              bottom: r.bottom
            };
          });

          // Only stand strictly on a card's top border when its top edge is cleanly below the navbar clearance
          const eduMaxTop = currentZone === 'education' ? vh * 0.68 : vh * 0.44;
          const visibleTopIdx = cards.findIndex((c) => c.top >= safeMinY && c.top <= eduMaxTop);

          if (visibleTopIdx !== -1) {
            desiredZone = 'education';
            const targetIdx = visibleTopIdx;

            if (currentZone === 'education' && !activeJump.active && targetIdx !== eduState.currentIdx) {
              // Step sequentially 1 container at a time so fast scrolling never jumps over intermediate cards
              eduState.currentIdx += Math.sign(targetIdx - eduState.currentIdx);
              startTimedJump('education', 0.78, 76, false);
            } else if (currentZone !== 'education') {
              eduState.currentIdx = targetIdx;
            }

            window.dispatchEvent(new CustomEvent('portfolio:roadmap-step', { detail: { index: eduState.currentIdx } }));
            const activeCard = cards[eduState.currentIdx];

            dest = {
              px: activeCard.x,
              py: activeCard.y,
              heightPx: 102,
              yaw: eduState.currentIdx % 2 === 0 ? 0.28 : -0.28,
              pitchX: 0,
              jumpBlend: 0,
              shadowOpacity: 0.18,
              lockTight: true
            };
          }
        }
      }

      if (desiredZone !== currentZone) {
        currentZone = desiredZone;
        const bigSpin = desiredZone !== 'navbar';
        startTimedJump(desiredZone, 0.84, desiredZone === 'navbar' ? 68 : 96, bigSpin);
      }

      return dest;
    };

    let lastTimestamp = performance.now();

    const tick = (now) => {
      const dt = clamp((now - lastTimestamp) / 1000, 0.001, 0.05);
      lastTimestamp = now;
      time += dt;

      const scrollY = window.scrollY;
      const scrollDelta = scrollY - prevScrollY;
      prevScrollY = scrollY;

      if (scrollDelta < 0) {
        upwardAccum += -scrollDelta;
        downwardAccum = 0;
        if (currentZone === 'footer' && upwardAccum >= 12) {
          isReturningToTop = true;
        }
      } else if (scrollDelta > 0) {
        downwardAccum += scrollDelta;
        upwardAccum = 0;
        if (downwardAccum >= 18) {
          isReturningToTop = false;
        }
      }

      if (scrollY <= 24) {
        isReturningToTop = false;
        upwardAccum = 0;
        downwardAccum = 0;
      }

      if (Math.abs(scrollDelta) > 0.35) {
        scrollGraceTimer = 0.28;
        runDir = scrollDelta > 0 ? 1 : -1;
        scrollImpulse = Math.max(scrollImpulse, clamp(Math.abs(scrollDelta) * 0.022, 0.08, 0.9));
      } else {
        scrollGraceTimer = Math.max(0, scrollGraceTimer - dt);
        if (scrollGraceTimer <= 0) {
          scrollImpulse = damp(scrollImpulse, 0, 4.5, dt);
        }
      }

      const prevX = cur.px;
      const dest = computeDestination(dt);

      if (activeJump.active) {
        activeJump.timer += dt;
        const rawT = clamp(activeJump.timer / activeJump.duration, 0, 1);
        const jT = easeInOutSine(rawT);
        const parabola = 4 * rawT * (1 - rawT);
        const arc = parabola * activeJump.arcHeight;
        const nextH = lerp(activeJump.fromHeightPx, dest.heightPx, jT);
        const minJumpY = currentZone === 'navbar' ? nextH + 6 : Math.max(nextH + 8, dest.py - activeJump.arcHeight);

        cur.px = clamp(lerp(activeJump.fromX, dest.px, jT), 28, window.innerWidth - 28);
        cur.py = clamp(lerp(activeJump.fromY, dest.py, jT) - arc, nextH + 6, Math.max(minJumpY, window.innerHeight - 16));
        cur.heightPx = nextH;
        cur.yaw = lerp(activeJump.fromYaw, dest.yaw, jT) + (activeJump.spin ? jT * Math.PI * 2 : 0);
        cur.pitchX = lerp(0.18, -0.14, rawT) * parabola;
        cur.jumpBlend = Math.pow(parabola, 0.72);
        cur.shadowOpacity = lerp(0.16, 0.04, parabola);

        if (rawT >= 1) {
          activeJump.active = false;
          triggerSquash(0.84);
          if (currentZone === 'skills' && window.__characterArenaLanding) {
            window.__characterArenaLanding.justLandedId = bubbleHop.toId;
          }
        }
      } else {
        const isStandingOnBubble = currentZone === 'skills' && bubbleHop.phase === 'stand';
        const posLambda = isStandingOnBubble ? 48 : dest.lockTight ? 14 : 6.2;
        cur.px = damp(cur.px, dest.px, posLambda, dt);
        cur.py = damp(cur.py, dest.py, isStandingOnBubble ? 48 : dest.lockTight ? 18 : 8, dt);
        cur.heightPx = damp(cur.heightPx, dest.heightPx, 6.5, dt);
        cur.yaw = damp(cur.yaw, dest.yaw, 6, dt);
        cur.pitchX = damp(cur.pitchX, dest.pitchX || 0, 8, dt);
        cur.jumpBlend = damp(cur.jumpBlend, dest.jumpBlend || 0, 8, dt);
        cur.shadowOpacity = damp(cur.shadowOpacity, dest.shadowOpacity, 7, dt);
      }

      const targetSit = currentZone === 'experience' && !activeJump.active ? 1 : 0;
      const targetTypeSit = targetSit;
      const targetWave = currentZone === 'footer' && !activeJump.active ? 1 : 0;
      cur.sitBlend = damp(cur.sitBlend, targetSit, targetSit > cur.sitBlend ? 9 : 12, dt);
      cur.sitTypeBlend = damp(cur.sitTypeBlend, targetTypeSit, 9, dt);
      cur.sitWaveBlend = damp(cur.sitWaveBlend, targetWave, 7, dt);

      // Compute calm, scroll-proportional locomotion intensity (slow stroll on gentle scroll)
      const horizVel = Math.abs(cur.px - prevX) / dt;
      const moveSignal = currentZone === 'navbar' && !activeJump.active
        ? clamp(Math.max(scrollImpulse, horizVel / 340), 0, 1)
        : 0;
      walkSpeedSmooth = damp(walkSpeedSmooth, moveSignal, moveSignal > walkSpeedSmooth ? 7.5 : 4.0, dt);
      if (walkSpeedSmooth > 0.015) {
        walkPhase += Math.abs(cur.px - prevX) * 0.068 + walkSpeedSmooth * dt * 4.8;
      }

      // Damped harmonic spring for landing squash-and-stretch
      const springForce = (1 - squashY) * 140 - squashVel * 16;
      squashVel += springForce * dt;
      squashY = clamp(squashY + squashVel * dt, 0.78, 1.15);

      // Apply fluid running, jumping, and workstation-sitting skeletal animation on the rigged SkinnedMesh bones
      if (rigBones) {
        const isNavbarRun = currentZone === 'navbar' && !activeJump.active;
        const runAmt = isNavbarRun ? walkSpeedSmooth : 0;
        const strideSin = Math.sin(walkPhase);
        const strideCos = Math.cos(walkPhase);
        const stride = strideSin * runAmt;
        const jb = cur.jumpBlend;
        const sb = cur.sitBlend * (1 - jb);
        const sw = cur.sitWaveBlend * (1 - jb);
        const waveSin = Math.sin(time * 5.2);

        const runBounce = (1 - Math.abs(strideCos)) * runAmt * 0.036;
        const idleBreath = Math.sin(time * 2.1) * 0.007 * (1 - runAmt) * (1 - jb) * (1 - sb);

        const baseHipsY = 0.32 + runBounce + idleBreath;
        rigBones.hips.position.y = lerp(baseHipsY, 0.22 + Math.sin(time * 2.4) * 0.003, sb);
        rigBones.spine.rotation.y = stride * 0.16 * (1 - sb);
        rigBones.spine.rotation.z = -stride * 0.04 * (1 - sb);
        const standSpineX = lerp(runAmt * 0.14 + Math.sin(time * 2.1) * 0.02, -0.1 + cur.pitchX * 0.5, jb);
        rigBones.spine.rotation.x = lerp(standSpineX, 0.16, sb);

        rigBones.head.rotation.y = Math.sin(time * 1.1) * 0.07 * (1 - runAmt * 0.6) * (1 - jb) * (1 - sb);
        const standHeadX = lerp(-runAmt * 0.10 + Math.sin(time * 2.1) * 0.025, 0.08, jb);
        rigBones.head.rotation.x = lerp(standHeadX, 0.1 + Math.sin(time * 2.4) * 0.03, sb);
        rigBones.head.rotation.z = Math.sin(time * 2.6) * 0.06 * sw;

        // Upper arms hang comfortably at idle, pump while running, raise on jump, tuck when seated, or wave hi/tata when standing at Footer
        const baseRightArmZ = lerp(lerp(-0.32, 0.82, jb), 0.85 + waveSin * 0.2, sw);
        const baseRightArmX = lerp(lerp(stride * 0.72, -0.45, jb), -0.45, sw);
        rigBones.leftArm.rotation.z = lerp(lerp(0.32, -0.82, jb), 0.48, sb);
        rigBones.rightArm.rotation.z = lerp(baseRightArmZ, -0.48, sb);
        rigBones.leftArm.rotation.x = lerp(lerp(-stride * 0.72, -0.45, jb), -0.48 + Math.sin(time * 8.5) * 0.025, sb);
        rigBones.rightArm.rotation.x = lerp(baseRightArmX, -0.48 + Math.cos(time * 8.5) * 0.025, sb);

        // Elbows bend smoothly during running/jump, bend up for friendly wave in Footer, or type in Training
        const leftElbowFlex = lerp(0.18 + Math.max(0, strideSin) * 0.72 * runAmt, 0.55, jb);
        const rightElbowFlex = lerp(
          lerp(0.18 + Math.max(0, -strideSin) * 0.72 * runAmt, 0.55, jb),
          1.32,
          sw
        );
        const finalElbowL = lerp(leftElbowFlex, 1.04 + Math.sin(time * 10) * 0.05, sb);
        const finalElbowR = lerp(rightElbowFlex, 1.04 + Math.cos(time * 10) * 0.05, sb);
        rigBones.leftForearm.rotation.x = -finalElbowL;
        rigBones.rightForearm.rotation.x = -finalElbowR;
        rigBones.leftForearm.rotation.z = lerp(0, 0.22, sb);
        rigBones.rightForearm.rotation.z = lerp(waveSin * 0.36 * sw, -0.22, sb);
        rigBones.leftForearm.rotation.y = finalElbowL * lerp(0.38, 0.08, sb);
        rigBones.rightForearm.rotation.y = -finalElbowR * lerp(0.38, 0.08, sb);

        // Thighs drive smooth running gait, tuck mid-jump, or bend 75° forward to sit cleanly on the chair
        rigBones.leftLeg.rotation.x = lerp(lerp(stride * 0.82, -0.58, jb), -1.28, sb);
        rigBones.rightLeg.rotation.x = lerp(lerp(-stride * 0.82, -0.22, jb), -1.28, sb);

        // Knees flex on lift/jump or drop cleanly 78° down when seated (+rotation.x bends shin backward)
        const leftKneeFlex = lerp(Math.max(0, -strideCos) * 0.85 * runAmt, 0.85, jb);
        const rightKneeFlex = lerp(Math.max(0, strideCos) * 0.85 * runAmt, 0.65, jb);
        rigBones.leftKnee.rotation.x = lerp(leftKneeFlex, 1.34, sb);
        rigBones.rightKnee.rotation.x = lerp(rightKneeFlex, 1.34, sb);
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const visibleHeight = 2 * Math.tan((fov * Math.PI) / 360) * camZ;
      const visibleWidth = visibleHeight * (vw / Math.max(1, vh));
      const worldPerPx = visibleHeight / Math.max(1, vh);

      const worldX = ((cur.px / Math.max(1, vw)) - 0.5) * visibleWidth;
      const worldY = (0.5 - (cur.py / Math.max(1, vh))) * visibleHeight;

      const baseScale = cur.heightPx * worldPerPx;
      const xzScale = baseScale / Math.sqrt(squashY);
      charRoot.position.set(worldX, worldY, 0);
      charRoot.scale.set(xzScale, baseScale * squashY, xzScale);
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
      window.removeEventListener('portfolio:return-top', handleReturnTop);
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
