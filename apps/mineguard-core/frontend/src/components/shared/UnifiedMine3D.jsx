import React, { useState, useRef, useMemo, useEffect, forwardRef, useImperativeHandle } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Html, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import {
  FAULT_LINE,
  MAIN_TUNNEL_PTS,
  PANELS,
  SHAFT_POS,
  SUBSIDENCE_CENTER,
  getWorkerActivity,
  mineTwin,
  statusColor,
  stepMineTwin,
  syncMineTwin,
} from '../../utils/mineTwinStore';

export { statusColor };

// Drive the single shared mineTwin simulation at 1x real time inside the R3F loop
function TwinTicker() {
  useFrame(() => {
    stepMineTwin(performance.now());
  });
  return null;
}

// Observe html.dark class so WebGL background, grid, and materials follow the app theme live
function useIsDark() {
  const [dark, setDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  useEffect(() => {
    const el = document.documentElement;
    const obs = new MutationObserver(() => setDark(el.classList.contains('dark')));
    obs.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

// Smooth camera preset interpolation + external zoom/reset hook
function CameraRig({ preset, controlsRef, actionRef }) {
  const targetPos = useMemo(() => {
    if (preset === 'TOP') return new THREE.Vector3(0, 520, 1);
    if (preset === 'SECTION') return new THREE.Vector3(460, -10, 0);
    if (preset === 'TUNNELS') return new THREE.Vector3(160, 20, 260);
    return new THREE.Vector3(310, 235, 340);
  }, [preset]);
  const targetLook = useMemo(() => {
    if (preset === 'SECTION' || preset === 'TUNNELS') return new THREE.Vector3(0, -42, 0);
    return new THREE.Vector3(0, -15, 0);
  }, [preset]);
  const transitioningRef = useRef(false);
  const cameraRef = useRef(null);

  useEffect(() => {
    transitioningRef.current = true;
  }, [preset]);

  useEffect(() => {
    if (!actionRef) return;
    actionRef.current = {
      reset: () => {
        transitioningRef.current = true;
      },
      zoom: (dir) => {
        const cam = cameraRef.current;
        const ctl = controlsRef.current;
        if (!cam || !ctl) return;
        transitioningRef.current = false;
        const offset = cam.position.clone().sub(ctl.target);
        const factor = dir === 'in' ? 0.82 : 1.22;
        const nextLen = Math.max(110, Math.min(760, offset.length() * factor));
        offset.setLength(nextLen);
        cam.position.copy(ctl.target).add(offset);
        ctl.update();
      },
    };
  }, [actionRef, controlsRef]);

  useFrame(({ camera }) => {
    cameraRef.current = camera;
    if (!transitioningRef.current) return;
    camera.position.lerp(targetPos, 0.08);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLook, 0.08);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(targetPos) < 2) {
      transitioningRef.current = false;
    }
  });
  return null;
}

// Solid cutaway terrain + geological strata + aquifer + longwall panels + subsidence trough
function TerrainStrata({
  surfaceVisible,
  strataVisible,
  waterVisible,
  subsidenceVisible,
  panelsVisible,
  stress,
  liveRisk,
  dark,
  onSelect,
}) {
  const stressNorm = Math.max(0, Math.min(1, (stress + 30) / 130));
  const bowlDepth = Math.max(4, 10 + (liveRisk / 100) * 14 + stressNorm * 56);
  const discScale = 0.65 + stressNorm * 0.95;

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(420, 420, 56, 56);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const ridge =
        26 * Math.exp(-((x + 90) ** 2 + (z + 80) ** 2) / 24000) +
        9 * Math.sin(x * 0.025) * Math.cos(z * 0.022);
      const d2 = (x - 30) ** 2 + (z - 15) ** 2;
      const spread = 7500 + stressNorm * 6500;
      const bowl = subsidenceVisible ? bowlDepth * Math.exp(-d2 / spread) : 0;
      pos.setY(i, ridge - bowl);
    }
    geo.computeVertexNormals();
    return geo;
  }, [subsidenceVisible, bowlDepth, stressNorm]);

  const bowlColor = stress >= 35 ? '#dc2626' : stress >= 0 ? '#d97706' : '#15803d';

  return (
    <group>
      {/* Top surface terrain with real-time subsidence depression */}
      {surfaceVisible && (
        <group position={[0, 48, 0]}>
          <mesh geometry={terrainGeo} receiveShadow castShadow>
            <meshStandardMaterial
              color={dark ? '#475569' : '#b7b2a3'}
              roughness={0.88}
              metalness={0.04}
              transparent={!strataVisible}
              opacity={strataVisible ? 0.94 : 0.72}
            />
          </mesh>
          <mesh geometry={terrainGeo} position={[0, 0.25, 0]}>
            <meshBasicMaterial
              color={dark ? '#94a3b8' : '#57534a'}
              wireframe
              transparent
              opacity={dark ? 0.14 : 0.12}
            />
          </mesh>
        </group>
      )}

      {/* Geological strata cutaway */}
      {strataVisible && (
        <group>
          <mesh position={[0, 12, 0]} receiveShadow>
            <boxGeometry args={[420, 34, 420]} />
            <meshStandardMaterial
              color={dark ? '#6b5e4f' : '#d8cdb8'}
              roughness={0.92}
              transparent
              opacity={0.34}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, -34, 0]}>
            <boxGeometry args={[420, 20, 420]} />
            <meshStandardMaterial
              color={dark ? '#3f3f46' : '#a8a29e'}
              roughness={0.9}
              transparent
              opacity={0.42}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, -64, 0]} receiveShadow castShadow>
            <boxGeometry args={[420, 28, 420]} />
            <meshStandardMaterial color={dark ? '#1f2937' : '#334155'} roughness={0.85} metalness={0.08} />
          </mesh>
        </group>
      )}

      {/* Aquifer water table */}
      {waterVisible && (
        <mesh position={[0, -14, 0]}>
          <boxGeometry args={[418, 12, 418]} />
          <meshStandardMaterial
            color="#0284c7"
            roughness={0.25}
            metalness={0.15}
            transparent
            opacity={0.24}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Underground Longwall Panels (shared 1:1 with Mine2DMap) */}
      {panelsVisible && (
        <group>
          {PANELS.map((p) => (
            <group
              key={p.id}
              position={[p.x, -47, p.z]}
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.({
                  kind: 'structure',
                  id: p.id,
                  data: { name: p.label, type: 'Longwall Panel', status: p.status, detail: `Active coal extraction panel at Seam XII depth.` },
                });
              }}
            >
              <mesh>
                <boxGeometry args={[p.w, 6, p.d]} />
                <meshStandardMaterial color={p.color} transparent opacity={0.3} roughness={0.6} />
              </mesh>
              <mesh>
                <boxGeometry args={[p.w + 0.5, 6.4, p.d + 0.5]} />
                <meshBasicMaterial color={p.color} wireframe transparent opacity={0.55} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Live Subsidence Heat Disc */}
      {subsidenceVisible && (
        <group position={[SUBSIDENCE_CENTER.x, -49, SUBSIDENCE_CENTER.z]} scale={[discScale, 1, discScale]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[52, 88, 48]} />
            <meshBasicMaterial color={bowlColor} transparent opacity={0.32} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[52, 48]} />
            <meshBasicMaterial color={bowlColor} transparent opacity={0.48} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// Animated airflow particles moving through the main drift
function AirflowParticles({ curve }) {
  const pointsRef = useRef();
  const count = 36;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const pt = curve.getPoint(i / count);
      arr[i * 3] = pt.x;
      arr[i * 3 + 1] = pt.y + (Math.random() - 0.5) * 3;
      arr[i * 3 + 2] = pt.z + (Math.random() - 0.5) * 3;
    }
    return arr;
  }, [curve]);

  useFrame(({ clock }) => {
    if (!pointsRef.current) return;
    const attr = pointsRef.current.geometry.attributes.position;
    const tBase = clock.getElapsedTime() * 0.14;
    for (let i = 0; i < count; i++) {
      const t = (tBase + i / count) % 1;
      const pt = curve.getPoint(t);
      attr.setXYZ(i, pt.x, pt.y, pt.z);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#22c55e" size={3.2} transparent opacity={0.85} />
    </points>
  );
}

// Live clickable Sensor Node — clearly highlighted in-place with crisp flat beacon rings (zero blur glow)
function SensorPin({ sensor, position, idx, showLabels, selected, isPrimary, onSelect }) {
  const meshRef = useRef();
  const beaconRef = useRef();
  const color = statusColor(sensor.status);
  const upStatus = String(sensor.status || '').toUpperCase();
  const isCrit = upStatus === 'CRITICAL' || upStatus === 'DANGER';
  const isWarn = upStatus === 'WARNING' || upStatus === 'CAUTION';
  const highlightNode = isPrimary || isCrit || selected;
  const shouldShowLabel = isPrimary || selected || (showLabels && (isCrit || isWarn));
  const pinColor = isPrimary && !isCrit ? '#f58a4b' : color;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + idx * 0.7;
    if (meshRef.current) {
      if (isPrimary || isCrit) {
        meshRef.current.scale.setScalar(1.08 + Math.sin(t * 4.2) * 0.14);
      } else {
        meshRef.current.scale.setScalar(selected ? 1.35 : 1);
      }
    }
    if (beaconRef.current) {
      const p = (t * 0.75) % 1;
      const scale = 1 + p * (isPrimary || isCrit ? 2.1 : 1.35);
      beaconRef.current.scale.set(scale, scale, 1);
      beaconRef.current.material.opacity = (1 - p) * (isPrimary || isCrit ? 0.85 : 0.55);
    }
  });

  return (
    <group position={[position[0], -22, position[1]]}>
      {/* Vertical mast connecting sensor down to seam floor and up to surface */}
      <mesh position={[0, 38, 0]}>
        <cylinderGeometry args={[highlightNode ? 1.35 : 0.9, highlightNode ? 1.35 : 0.9, 76, 8]} />
        <meshStandardMaterial color={highlightNode ? pinColor : '#94a3b8'} roughness={0.4} metalness={0.55} />
      </mesh>
      {/* Mast highlight collar so our node pops immediately even zoomed out */}
      {(highlightNode || isWarn) && (
        <mesh position={[0, 14, 0]}>
          <cylinderGeometry args={[2.6, 2.6, 4.5, 12]} />
          <meshStandardMaterial color={isPrimary ? '#f58a4b' : pinColor} roughness={0.35} metalness={0.4} />
        </mesh>
      )}
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.({ kind: 'sensor', id: sensor.id, data: sensor });
        }}
        castShadow
      >
        <octahedronGeometry args={[isPrimary ? 9.5 : selected ? 9 : 6.8, 0]} />
        <meshStandardMaterial color={pinColor} roughness={0.28} metalness={0.45} />
      </mesh>
      {/* Crisp ground-level anchor ring directly beneath every TerraMesh node */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -25.6, 0]}>
        <ringGeometry args={[isPrimary ? 8.5 : 5.5, isPrimary ? 11.5 : 7.6, 24]} />
        <meshBasicMaterial color={isPrimary ? '#f58a4b' : pinColor} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
      {/* Flat animated pulsing beacon ring around our primary / critical / warning / selected nodes */}
      {(highlightNode || isWarn) && (
        <mesh ref={beaconRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -25.4, 0]}>
          <ringGeometry args={[9.5, 12.2, 28]} />
          <meshBasicMaterial color={isPrimary ? '#f58a4b' : pinColor} side={THREE.DoubleSide} transparent opacity={0.75} depthWrite={false} />
        </mesh>
      )}
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
          <ringGeometry args={[12, 16, 24]} />
          <meshBasicMaterial color="#f58a4b" side={THREE.DoubleSide} />
        </mesh>
      )}
      {shouldShowLabel && (
        <Html position={[0, isPrimary ? 26 : 22 + (idx % 3) * 18, 0]} center distanceFactor={440}>
          <div
            style={{
              background: isCrit ? 'rgb(var(--rd-950))' : isWarn ? 'rgb(var(--am-950))' : 'rgb(var(--cu-950))',
              color: isCrit ? 'rgb(var(--rd-500))' : isWarn ? 'rgb(var(--am-500))' : 'rgb(var(--cu-500))',
              border: `${isPrimary || selected ? '2px' : '1px'} solid ${isPrimary ? '#f58a4b' : isCrit ? 'rgb(var(--rd-800))' : isWarn ? 'rgb(var(--am-800))' : 'rgb(var(--cu-500))'}`,
              padding: isPrimary ? '4px 11px' : '3px 9px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {isPrimary ? `NODE: ${sensor.id} · ${upStatus || 'ACTIVE'}` : sensor.id}
          </div>
        </Html>
      )}
    </group>
  );
}

// Live clickable LEGO-style Minifigure Miner reading directly from shared mineTwin store
function WorkerMarker({ index, showLabels, selected, onSelect }) {
  const rootRef = useRef();
  const figRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const toolRef = useRef();
  const tabletRef = useRef();
  const ringMatRef = useRef();
  const workRingRef = useRef();
  const linkLineRef = useRef();

  const wInit = mineTwin.workers[index];
  const vestColor = statusColor(wInit?.status);
  const upStatus = String(wInit?.status || '').toUpperCase();
  const isDanger = upStatus === 'DANGER' || upStatus === 'CRITICAL' || upStatus === 'EVACUATE';
  const skinColor = '#f5c542';
  const pantsColor = '#1e3a5f';
  const hatColor = isDanger ? '#dc2626' : '#facc15';

  // Link line geometry updated directly when inspecting a TerraMesh node
  const linkGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    return geo;
  }, []);

  useEffect(() => () => linkGeo.dispose(), [linkGeo]);

  useFrame(({ clock }) => {
    const st = mineTwin.workers[index];
    if (!st) return;
    const t = clock.getElapsedTime() + index * 1.1;
    const walking = st.mode === 'walk';
    const alertNow = isDanger || st.inCriticalPanel;

    if (rootRef.current) {
      rootRef.current.position.set(st.x, -48, st.z);
      rootRef.current.rotation.y = st.heading;
    }

    if (figRef.current) {
      figRef.current.position.y = walking
        ? Math.abs(Math.sin(t * (alertNow ? 9 : 7))) * (alertNow ? 1.4 : 0.7)
        : Math.sin(t * 2.5) * 0.25;
      figRef.current.rotation.y = walking ? 0 : Math.sin(t * 1.4) * 0.22;
    }

    if (leftLegRef.current && rightLegRef.current) {
      const legSwing = walking ? Math.sin(t * (alertNow ? 9 : 7)) * 0.55 : 0;
      leftLegRef.current.rotation.x = legSwing;
      rightLegRef.current.rotation.x = -legSwing;
    }
    if (leftArmRef.current && rightArmRef.current) {
      if (walking) {
        const armSwing = Math.sin(t * (alertNow ? 9 : 7)) * 0.48;
        leftArmRef.current.rotation.x = -armSwing;
        rightArmRef.current.rotation.x = armSwing;
      } else if (st.job === 'pickaxe') {
        leftArmRef.current.rotation.x = -0.35;
        rightArmRef.current.rotation.x = -0.9 + Math.sin(t * 7.5) * 0.95;
      } else if (st.job === 'inspect') {
        leftArmRef.current.rotation.x = -0.95;
        rightArmRef.current.rotation.x = -0.85 + Math.sin(t * 2.4) * 0.14;
      } else {
        leftArmRef.current.rotation.x = -0.25;
        rightArmRef.current.rotation.x = -1.35 + Math.sin(t * 1.8) * 0.28;
      }
    }

    if (toolRef.current) toolRef.current.visible = !walking && st.job === 'pickaxe';
    if (tabletRef.current) tabletRef.current.visible = !walking && st.job === 'inspect';

    if (ringMatRef.current) {
      ringMatRef.current.color.set(selected ? '#f58a4b' : st.inCriticalPanel ? '#dc2626' : vestColor);
    }

    if (workRingRef.current) {
      if (!walking) {
        const p = (t * 0.9) % 1;
        workRingRef.current.visible = true;
        workRingRef.current.scale.set(1 + p * 0.85, 1 + p * 0.85, 1);
        workRingRef.current.material.opacity = (1 - p) * 0.72;
        workRingRef.current.material.color.set(st.inCriticalPanel ? '#dc2626' : '#f58a4b');
      } else {
        workRingRef.current.visible = false;
      }
    }

    // Update thin dashed inspection link line directly from miner -> target node
    if (linkLineRef.current) {
      const showLink = !walking && st.job === 'inspect' && st.targetNodeX != null && st.targetNodeZ != null;
      linkLineRef.current.visible = showLink;
      if (showLink) {
        const attr = linkGeo.attributes.position;
        attr.setXYZ(0, st.x, -38, st.z);
        attr.setXYZ(1, st.targetNodeX, -22, st.targetNodeZ);
        attr.needsUpdate = true;
      }
    }
  });

  if (!wInit) return null;

  const handleClick = (e) => {
    e.stopPropagation();
    const st = mineTwin.workers[index] || wInit;
    onSelect?.({
      kind: 'worker',
      id: st.id,
      data: {
        ...st,
        current_activity: getWorkerActivity(st),
      },
    });
  };

  return (
    <>
      <line ref={linkLineRef} geometry={linkGeo} visible={false}>
        <lineBasicMaterial color="#f58a4b" transparent opacity={0.85} />
      </line>
      <group
        ref={rootRef}
        position={[wInit.x, -48, wInit.z]}
        scale={selected ? 1.35 : 1}
        onClick={handleClick}
      >
        <group ref={figRef}>
          <group ref={leftLegRef} position={[-1.4, 5.2, 0]}>
            <mesh position={[0, -2.4, 0]} castShadow><boxGeometry args={[2.1, 5.2, 2.4]} /><meshStandardMaterial color={pantsColor} roughness={0.55} /></mesh>
            <mesh position={[0, -4.8, 0.5]} castShadow><boxGeometry args={[2.1, 0.9, 3.2]} /><meshStandardMaterial color="#18181b" roughness={0.7} /></mesh>
          </group>
          <group ref={rightLegRef} position={[1.4, 5.2, 0]}>
            <mesh position={[0, -2.4, 0]} castShadow><boxGeometry args={[2.1, 5.2, 2.4]} /><meshStandardMaterial color={pantsColor} roughness={0.55} /></mesh>
            <mesh position={[0, -4.8, 0.5]} castShadow><boxGeometry args={[2.1, 0.9, 3.2]} /><meshStandardMaterial color="#18181b" roughness={0.7} /></mesh>
          </group>
          <mesh position={[0, 5.7, 0]} castShadow><boxGeometry args={[5.0, 0.9, 2.6]} /><meshStandardMaterial color="#18181b" roughness={0.65} /></mesh>
          <mesh position={[0, 8.7, 0]} castShadow><boxGeometry args={[5.2, 5.2, 2.8]} /><meshStandardMaterial color={vestColor} roughness={0.42} metalness={0.05} /></mesh>
          <mesh position={[0, 7.6, 1.44]}><boxGeometry args={[5.25, 0.6, 0.08]} /><meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.35} /></mesh>
          <mesh position={[0, 9.6, 1.44]}><boxGeometry args={[5.25, 0.6, 0.08]} /><meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.35} /></mesh>
          <group ref={leftArmRef} position={[-3.5, 10.6, 0]}>
            <mesh position={[0, -2.0, 0]} rotation={[0, 0, 0.14]} castShadow><boxGeometry args={[1.6, 4.6, 1.8]} /><meshStandardMaterial color={vestColor} roughness={0.45} /></mesh>
            <mesh position={[-0.4, -4.5, 0]}><cylinderGeometry args={[0.75, 0.75, 1.2, 10]} /><meshStandardMaterial color={skinColor} roughness={0.35} /></mesh>
          </group>
          <group ref={rightArmRef} position={[3.5, 10.6, 0]}>
            <mesh position={[0, -2.0, 0]} rotation={[0, 0, -0.14]} castShadow><boxGeometry args={[1.6, 4.6, 1.8]} /><meshStandardMaterial color={vestColor} roughness={0.45} /></mesh>
            <mesh position={[0.4, -4.5, 0]}><cylinderGeometry args={[0.75, 0.75, 1.2, 10]} /><meshStandardMaterial color={skinColor} roughness={0.35} /></mesh>
            <group ref={toolRef} position={[0.5, -4.6, 1.5]} rotation={[0.45, 0, 0]} visible={false}>
              <mesh position={[0, 0, 2.2]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.28, 0.28, 6.2, 6]} />
                <meshStandardMaterial color="#92400e" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.1, 4.9]} rotation={[0, 0, Math.PI / 2]}>
                <boxGeometry args={[0.55, 4.4, 0.65]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.75} />
              </mesh>
            </group>
            <group ref={tabletRef} position={[-1.0, -4.2, 1.8]} rotation={[-0.35, 0, 0]} visible={false}>
              <mesh>
                <boxGeometry args={[2.2, 0.35, 1.6]} />
                <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4} />
              </mesh>
              <mesh position={[0, 0.22, 0]}>
                <boxGeometry args={[1.7, 0.08, 1.2]} />
                <meshBasicMaterial color="#f58a4b" />
              </mesh>
            </group>
          </group>
          <mesh position={[0, 11.7, 0]}><cylinderGeometry args={[1.05, 1.05, 0.9, 12]} /><meshStandardMaterial color={skinColor} roughness={0.35} /></mesh>
          <mesh position={[0, 13.7, 0]} castShadow><cylinderGeometry args={[2.1, 2.1, 3.2, 16]} /><meshStandardMaterial color={skinColor} roughness={0.32} /></mesh>
          <mesh position={[-0.7, 13.9, 2.02]}><sphereGeometry args={[0.25, 8, 8]} /><meshBasicMaterial color="#18181b" /></mesh>
          <mesh position={[0.7, 13.9, 2.02]}><sphereGeometry args={[0.25, 8, 8]} /><meshBasicMaterial color="#18181b" /></mesh>
          <mesh position={[0, 15.2, 0]} castShadow><cylinderGeometry args={[2.35, 2.35, 0.5, 16]} /><meshStandardMaterial color={hatColor} roughness={0.3} /></mesh>
          <mesh position={[0, 15.5, 0]} castShadow><sphereGeometry args={[2.15, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={hatColor} roughness={0.28} /></mesh>
          <mesh position={[0, 15.35, 2.3]}><boxGeometry args={[1.2, 0.55, 0.6]} /><meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.5} /></mesh>
          <mesh position={[0, 16.2, 1.95]}><boxGeometry args={[0.9, 0.7, 0.55]} /><meshStandardMaterial color="#ffffff" emissive="#fef08a" emissiveIntensity={0.9} /></mesh>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]}>
          <ringGeometry args={[4.4, 6.2, 24]} />
          <meshBasicMaterial ref={ringMatRef} color={selected ? '#f58a4b' : vestColor} side={THREE.DoubleSide} transparent opacity={0.9} />
        </mesh>
        <mesh ref={workRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.28, 0]} visible={false}>
          <ringGeometry args={[6.4, 8.2, 24]} />
          <meshBasicMaterial color="#f58a4b" side={THREE.DoubleSide} transparent opacity={0.6} depthWrite={false} />
        </mesh>
        {(selected || (showLabels && isDanger)) && (
          <Html position={[0, 21, 0]} center distanceFactor={440}>
            <div
              style={{
                background: isDanger ? 'rgb(var(--rd-950))' : 'rgb(var(--n-900))',
                color: isDanger ? 'rgb(var(--rd-500))' : 'rgb(var(--n-100))',
                border: `1px solid ${selected ? '#f58a4b' : isDanger ? 'rgb(var(--rd-800))' : 'rgb(var(--n-700))'}`,
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '10px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
              }}
            >
              {wInit.name || wInit.code}
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

/**
 * Shared Unified 3D Digital Mine Twin Scene (used by BOTH DigitalTwinModal AND DigitalTwinView)
 */
const UnifiedMine3D = forwardRef(function UnifiedMine3D(
  {
    sensors = [],
    workers = [],
    routes = [],
    liveRisk = 0,
    stress = 0,
    layers = {},
    showLabels = false,
    preset = 'ISOMETRIC',
    autoRotate = false,
    selectedObj = null,
    onSelectObj,
  },
  ref
) {
  const dark = useIsDark();
  const controlsRef = useRef(null);
  const actionRef = useRef(null);

  useImperativeHandle(ref, () => ({
    resetCamera: () => actionRef.current?.reset(),
    zoomIn: () => actionRef.current?.zoom('in'),
    zoomOut: () => actionRef.current?.zoom('out'),
  }));

  const cfg = {
    surface: layers.surface ?? layers.groundSurface ?? true,
    subsidence: layers.subsidence ?? layers.subsidenceZone ?? true,
    strata: layers.strata ?? layers.geologicalLayers ?? true,
    water: layers.water ?? layers.waterTable ?? true,
    panels: layers.panels ?? layers.undergroundPanels ?? true,
    tunnels: layers.tunnels ?? layers.tunnelNetwork ?? true,
    sensors: layers.sensors ?? true,
    workers: layers.workers ?? layers.tunnelNetwork ?? true,
    faults: layers.faults ?? true,
    infrastructure: layers.infrastructure ?? true,
  };

  // Keep the shared mineTwin store synced WITHOUT resetting roaming miner positions across 2D <-> 3D
  useMemo(() => {
    syncMineTwin(sensors, workers);
  }, [sensors, workers]);

  const mainTunnel = useMemo(
    () => MAIN_TUNNEL_PTS.map(([x, z]) => new THREE.Vector3(x, -48, z)),
    []
  );
  const tunnelCurve = useMemo(() => new THREE.CatmullRomCurve3(mainTunnel), [mainTunnel]);
  const visibleSensors = mineTwin.sensors;
  const primaryNodeId = mineTwin.primaryNodeId;
  const visibleWorkers = mineTwin.workers;
  const safeRoute = routes?.find((r) => r.status === 'SAFE');
  const blockedRoute = routes?.find((r) => r.status === 'BLOCKED');

  // Expose live verification ledger for DigitalTwinView's Verify tool
  useEffect(() => {
    const ledger = [
      ...visibleSensors.map((s) => ({ twin_id: s.id, entity_type: 'sensor', status_3d: s.status, x: Number(s.x.toFixed(1)), z: Number(s.z.toFixed(1)) })),
      ...visibleWorkers.map((w) => ({ twin_id: w.id, entity_type: 'worker', status_3d: w.status, x: Number(w.x.toFixed(1)), z: Number(w.z.toFixed(1)) })),
    ];
    window.__TERRAMESH_TWIN_LEDGER = ledger;
    window.__TERRAMESH_TWIN_VERIFY = () => ({
      engine: 'UnifiedMine3D + mineTwinStore (2D/3D linked)',
      timestamp: new Date().toISOString(),
      sensors_rendered: visibleSensors.length,
      workers_rendered: visibleWorkers.length,
      primary_node: primaryNodeId,
      live_risk: liveRisk,
      stress_pct: stress,
    });
  }, [visibleSensors, visibleWorkers, primaryNodeId, liveRisk, stress]);

  const bgHex = dark ? '#161b22' : '#eef1f4';

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}
      onPointerMissed={() => onSelectObj?.(null)}
    >
      <color attach="background" args={[bgHex]} />
      <fog attach="fog" args={[bgHex, 420, 1100]} />
      <PerspectiveCamera makeDefault position={[310, 235, 340]} fov={42} near={1} far={2200} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.06}
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
        maxPolarAngle={Math.PI / 1.85}
        minDistance={110}
        maxDistance={760}
      />
      <CameraRig preset={preset} controlsRef={controlsRef} actionRef={actionRef} />
      <TwinTicker />

      <hemisphereLight args={[dark ? '#93c5fd' : '#ffffff', dark ? '#1f2937' : '#d6d3d1', 1.1]} />
      <directionalLight position={[220, 380, 180]} intensity={1.9} color="#fff7ed" castShadow />
      <directionalLight position={[-180, 140, -160]} intensity={0.65} color="#bfdbfe" />

      <Grid
        position={[0, -80, 0]}
        args={[900, 900]}
        cellSize={30}
        cellThickness={0.5}
        cellColor={dark ? '#334155' : '#cbd5e1'}
        sectionSize={150}
        sectionThickness={1}
        sectionColor={dark ? '#475569' : '#94a3b8'}
        fadeDistance={750}
      />

      <TerrainStrata
        surfaceVisible={cfg.surface}
        strataVisible={cfg.strata}
        waterVisible={cfg.water}
        subsidenceVisible={cfg.subsidence}
        panelsVisible={cfg.panels}
        stress={stress}
        liveRisk={liveRisk}
        dark={dark}
        onSelect={onSelectObj}
      />

      {/* Surface Headframe & Pithead Shaft (synced 1:1 with Mine2DMap) */}
      {cfg.infrastructure && (
        <group
          position={[SHAFT_POS.x, 0, SHAFT_POS.z]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectObj?.({
              kind: 'structure',
              id: 'shaft01',
              data: { name: 'Pithead Shaft 01', type: 'Main Access Shaft', status: 'OPERATIONAL', detail: 'Primary vertical hoist connecting surface to coal seam level.' },
            });
          }}
        >
          <mesh position={[0, 13, 0]} castShadow>
            <cylinderGeometry args={[6.5, 6.5, 138, 16]} />
            <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[0, 94, 0]} castShadow>
            <boxGeometry args={[20, 24, 20]} />
            <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.4} />
          </mesh>
          <mesh position={[28, 72, -10]} castShadow>
            <boxGeometry args={[26, 14, 18]} />
            <meshStandardMaterial color="#475569" roughness={0.65} />
          </mesh>
          {showLabels && (
            <Html position={[0, 118, 0]} center distanceFactor={460}>
              <div style={{ background: 'rgb(var(--n-900))', color: 'rgb(var(--n-100))', border: '1px solid rgb(var(--n-700))', padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, whiteSpace: 'nowrap', pointerEvents: 'none' }}>
                Shaft 01
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Main Underground Drift + Airflow Particles + Evacuation Line */}
      {cfg.tunnels && (
        <group>
          <mesh>
            <tubeGeometry args={[tunnelCurve, 48, 4.5, 10, false]} />
            <meshStandardMaterial color="#334155" roughness={0.78} metalness={0.2} />
          </mesh>
          <Line points={mainTunnel} color={blockedRoute && !safeRoute ? '#dc2626' : '#15803d'} lineWidth={3} />
          <AirflowParticles curve={tunnelCurve} />
          {showLabels && safeRoute && (
            <Html position={[118, -32, 35]} center distanceFactor={460}>
              <div style={{ background: 'rgb(var(--gr-950))', color: 'rgb(var(--gr-500))', border: '1px solid rgb(var(--gr-800))', padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 700, whiteSpace: 'nowrap', pointerEvents: 'none' }}>
                {safeRoute.name}
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Geological Fault Plane */}
      {cfg.faults && (
        <group
          position={[(FAULT_LINE.x1 + FAULT_LINE.x2) / 2, -18, (FAULT_LINE.z1 + FAULT_LINE.z2) / 2]}
          rotation={[0, Math.PI / 6, Math.PI / 9]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectObj?.({
              kind: 'structure',
              id: 'fault03',
              data: { name: 'Damodar Fault F-03', type: 'Geological Fault Plane', status: 'MONITORED', detail: 'Active shear zone intersecting overburden strata above Panel 17-B.' },
            });
          }}
        >
          <mesh>
            <planeGeometry args={[230, 145]} />
            <meshStandardMaterial color="#dc2626" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh>
            <planeGeometry args={[230, 145]} />
            <meshBasicMaterial color="#dc2626" wireframe transparent opacity={0.28} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Live Sensors — synced 1:1 with 2D floor map; primary node highlighted right in place */}
      {cfg.sensors &&
        visibleSensors.map((s, idx) => (
          <SensorPin
            key={s.id || idx}
            sensor={s}
            idx={idx}
            position={[s.x, s.z]}
            showLabels={showLabels}
            isPrimary={s.id === primaryNodeId}
            selected={selectedObj?.kind === 'sensor' && selectedObj?.data?.id === s.id}
            onSelect={onSelectObj}
          />
        ))}

      {/* Live LEGO Minifigure Workers — exact same live store & positions as 2D floor map */}
      {cfg.workers &&
        visibleWorkers.map((w, idx) => (
          <WorkerMarker
            key={w.id || w.code || idx}
            index={idx}
            showLabels={showLabels}
            selected={selectedObj?.kind === 'worker' && selectedObj?.data?.id === w.id}
            onSelect={onSelectObj}
          />
        ))}
    </Canvas>
  );
});

export default UnifiedMine3D;
