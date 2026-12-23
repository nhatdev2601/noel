"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

const TREE_POSITION = [0, -0.08, -1.7];
const TREE_SCALE = 2.35;
const REINDEER_SCALE = 1.125;
const WISHES = [
  ["Không phải món quà đắt tiền.", "Là một bữa cơm ấm."],
  ["Không phải chỉ là hạt gạo.", "Là bao nắng mưa gom lại."],
  ["Không phải lời chúc cầu kỳ.", "Là mong bạn luôn no đủ, bình an."],
];

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function Sky({ lowPower, reducedMotion }) {
  const stars = useMemo(() => {
    const random = seededRandom(481);
    const points = [];
    for (let index = 0; index < (lowPower ? 120 : 240); index += 1) {
      const angle = random() * Math.PI * 2;
      const elevation = random() * 1.35;
      const radius = 62;
      points.push(
        Math.cos(angle) * Math.cos(elevation) * radius,
        Math.sin(elevation) * radius,
        -Math.sin(angle) * Math.cos(elevation) * radius,
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return geometry;
  }, [lowPower]);
  const starField = useRef();

  useFrame((state, delta) => {
    if (starField.current && !reducedMotion) starField.current.rotation.y += delta * 0.002;
  });

  return (
    <>
      <mesh>
        <sphereGeometry args={[70, 32, 24]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          uniforms={{}}
          vertexShader="varying vec3 vPosition; void main(){vPosition=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"
          fragmentShader="varying vec3 vPosition; void main(){float h=clamp(vPosition.y*0.5+0.5,0.0,1.0);vec3 horizon=vec3(0.13,0.25,0.39);vec3 zenith=vec3(0.015,0.045,0.13);gl_FragColor=vec4(mix(horizon,zenith,smoothstep(0.0,0.9,h)),1.0);}"
        />
      </mesh>
      <points ref={starField} geometry={stars}>
        <pointsMaterial color="#fff0cb" size={0.075} sizeAttenuation transparent opacity={0.8} depthWrite={false} />
      </points>
      <group position={[-3.1, 6.8, -12]}>
        <mesh>
          <sphereGeometry args={[0.72, 32, 24]} />
          <meshBasicMaterial color="#f4edcf" />
        </mesh>
        <mesh scale={2.2}>
          <sphereGeometry args={[0.72, 24, 16]} />
          <meshBasicMaterial color="#dce8f4" transparent opacity={0.1} depthWrite={false} />
        </mesh>
        <pointLight color="#c4d9f4" intensity={1.4} distance={25} decay={2} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[90, 90, 1, 1]} />
        <meshStandardMaterial color="#d4e0e8" roughness={1} />
      </mesh>
      {[-15, -10, -5, 1, 8, 14].map((x, index) => (
        <mesh key={x} position={[x, -0.32 + (index % 2) * 0.1, -10 - (index % 3) * 2]} scale={[4.8, 0.72, 2.8]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color={index % 2 ? "#b9cbd8" : "#d8e3eb"} roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function Garland({ welcome, reducedMotion, lowPower }) {
  const warmBulbs = useRef();
  const goldBulbs = useRef();
  const count = lowPower ? 100 : 156;
  const geometry = useMemo(() => new THREE.SphereGeometry(0.018, 7, 5), []);
  const materials = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: "#fff1c2", emissive: "#ffbb55", emissiveIntensity: 1.1, roughness: 0.22 }),
    new THREE.MeshStandardMaterial({ color: "#ffe3a0", emissive: "#efa92d", emissiveIntensity: 0.5, roughness: 0.22 }),
  ], []);

  useEffect(() => {
    if (!warmBulbs.current || !goldBulbs.current) return;
    const dummy = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const t = index / Math.max(1, count - 1);
      const angle = t * Math.PI * 2 * 3.8;
      const radius = 0.68 * (1 - t) + 0.12;
      dummy.position.set(Math.cos(angle) * radius, 0.19 + t * 1.5, Math.sin(angle) * radius);
      dummy.scale.setScalar(index % 5 === 0 ? 1.2 : 0.9);
      dummy.updateMatrix();
      const bulbs = index % 2 === 0 ? warmBulbs.current : goldBulbs.current;
      bulbs.setMatrixAt(Math.floor(index / 2), dummy.matrix);
    }
    warmBulbs.current.instanceMatrix.needsUpdate = true;
    goldBulbs.current.instanceMatrix.needsUpdate = true;
  }, [count]);

  useFrame((state) => {
    const pulse = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2.2) * 0.38;
    materials[0].emissiveIntensity = (welcome ? 1.6 : 1.15) + pulse;
    materials[1].emissiveIntensity = (welcome ? 1.35 : 0.85) - pulse;
    if (!reducedMotion && warmBulbs.current && goldBulbs.current) {
      const sway = Math.sin(state.clock.elapsedTime * 0.22) * 0.012;
      warmBulbs.current.rotation.y = sway;
      goldBulbs.current.rotation.y = sway;
    }
  });

  const instancesPerColor = count / 2;
  return (
    <>
      <instancedMesh ref={warmBulbs} args={[geometry, materials[0], instancesPerColor]} />
      <instancedMesh ref={goldBulbs} args={[geometry, materials[1], instancesPerColor]} />
    </>
  );
}

function Ornaments({ lowPower }) {
  const red = useRef();
  const gold = useRef();
  const counts = lowPower ? [14, 14] : [22, 22];
  const geometry = useMemo(() => new THREE.SphereGeometry(0.05, 10, 8), []);
  const materials = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: "#d8e0e3", metalness: 0.72, roughness: 0.2 }),
    new THREE.MeshStandardMaterial({ color: "#f1c85b", metalness: 0.7, roughness: 0.2, emissive: "#6b4512", emissiveIntensity: 0.12 }),
  ], []);
  const refs = [red, gold];

  useEffect(() => {
    const random = seededRandom(782);
    refs.forEach((ref, colorIndex) => {
      if (!ref.current) return;
      const dummy = new THREE.Object3D();
      for (let index = 0; index < counts[colorIndex]; index += 1) {
        const tier = (index + random() * 0.6) / counts[colorIndex];
        const angle = index * 2.399 + colorIndex * Math.PI + random() * 0.32;
        const radius = (0.72 * (1 - tier) + 0.08) * (0.94 + random() * 0.08);
        dummy.position.set(Math.cos(angle) * radius, 0.23 + tier * 1.38, Math.sin(angle) * radius);
        dummy.scale.setScalar(0.82 + random() * 0.3);
        dummy.updateMatrix();
        ref.current.setMatrixAt(index, dummy.matrix);
      }
      ref.current.instanceMatrix.needsUpdate = true;
    });
  }, [counts]);

  return refs.map((ref, index) => (
    <instancedMesh key={index} ref={ref} args={[geometry, materials[index], counts[index]]} />
  ));
}

function createFoliageGeometry() {
  const height = 1.58;
  const geometry = new THREE.ConeGeometry(0.67, height, 64, 36);
  const position = geometry.attributes.position;
  const colors = [];

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const tier = THREE.MathUtils.clamp((y + height / 2) / height, 0, 1);
    const angle = Math.atan2(z, x);
    const radius = Math.hypot(x, z);
    const variation = (
      Math.sin(angle * 11 + tier * 23) * 0.026
      + Math.sin(angle * 27 - tier * 41) * 0.012
    ) * (1 - tier);
    const newRadius = radius + variation;
    const scale = radius > 0 ? newRadius / radius : 1;
    position.setXYZ(index, x * scale, y, z * scale);

    const shade = 0.2 + 0.045 * Math.sin(angle * 8 + tier * 17) + 0.025 * Math.cos(angle * 19 - tier * 31);
    const color = new THREE.Color().setHSL(0.32 + tier * 0.012, 0.67, shade);
    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.translate(0, 0.95, 0);
  geometry.computeVertexNormals();
  return geometry;
}

function EvergreenBranches({ lowPower }) {
  const branches = useRef();
  const tierCount = lowPower ? 10 : 13;
  const branchesPerTier = lowPower ? 20 : 24;
  const count = tierCount * branchesPerTier;
  const geometry = useMemo(() => new THREE.ConeGeometry(0.5, 1, 5, 1), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92 }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const direction = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!branches.current) return;
    const random = seededRandom(257);
    let instance = 0;

    for (let tierIndex = 0; tierIndex < tierCount; tierIndex += 1) {
      const tier = (tierIndex + 0.45) / tierCount;
      const y = 0.19 + tier * 1.48;
      const coneRadius = 0.67 * (1 - tier);
      const radius = coneRadius * 0.62 + 0.02;

      for (let branchIndex = 0; branchIndex < branchesPerTier; branchIndex += 1) {
        const angle = (branchIndex / branchesPerTier) * Math.PI * 2 + tierIndex * 0.31 + random() * 0.12;
        const length = 0.46 * (1 - tier * 0.45) + 0.18;
        direction.set(Math.cos(angle) * 0.92, -0.34, Math.sin(angle) * 0.92).normalize();
        dummy.position.set(
          Math.cos(angle) * radius,
          y + (random() - 0.5) * 0.045,
          Math.sin(angle) * radius,
        );
        dummy.quaternion.setFromUnitVectors(up, direction);
        dummy.scale.set(0.25 * (1 - tier * 0.42), length, 0.25 * (1 - tier * 0.42));
        dummy.updateMatrix();
        branches.current.setMatrixAt(instance, dummy.matrix);

        const green = new THREE.Color().setHSL(
          0.32 + random() * 0.025,
          0.62 + random() * 0.14,
          0.2 + random() * 0.13,
        );
        branches.current.setColorAt(instance, green);
        instance += 1;
      }
    }

    branches.current.instanceMatrix.needsUpdate = true;
    if (branches.current.instanceColor) branches.current.instanceColor.needsUpdate = true;
  }, [branchesPerTier, count, dummy, direction, tierCount, up]);

  return (
    <instancedMesh
      ref={branches}
      args={[geometry, material, count]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

function SnowBase({ lowPower }) {
  const fluffs = useRef();
  const count = lowPower ? 12 : 18;
  const points = useMemo(() => {
    const random = seededRandom(820);
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + random() * 0.3;
      const radius = 0.52 + random() * 0.2;
      return [
        Math.cos(angle) * radius,
        0.09 + random() * 0.05,
        Math.sin(angle) * radius,
        0.1 + random() * 0.07,
      ];
    });
  }, [count]);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 10, 8), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f2f5f2", roughness: 1 }), []);

  useEffect(() => {
    if (!fluffs.current) return;
    const dummy = new THREE.Object3D();
    points.forEach(([x, y, z, size], index) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(size * 1.35, size * 0.8, size);
      dummy.updateMatrix();
      fluffs.current.setMatrixAt(index, dummy.matrix);
    });
    fluffs.current.instanceMatrix.needsUpdate = true;
  }, [points]);

  return (
    <>
      <mesh position={[0, 0.065, 0]} scale={[0.8, 0.065, 0.68]} receiveShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#e9f0f0" roughness={1} />
      </mesh>
      <instancedMesh ref={fluffs} args={[geometry, material, count]} receiveShadow />
    </>
  );
}

function TopStar({ welcome, reducedMotion }) {
  const star = useRef();
  const halo = useRef();
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * Math.PI * 2 - Math.PI / 2;
      const radius = index % 2 === 0 ? 0.34 : 0.15;
      const point = [Math.cos(angle) * radius, Math.sin(angle) * radius];
      if (!index) shape.moveTo(...point);
      else shape.lineTo(...point);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.018, bevelThickness: 0.02 });
  }, []);

  useFrame((state) => {
    if (star.current && !reducedMotion) {
      star.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.38) * 0.16;
      star.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
    }
    if (halo.current) {
      halo.current.material.opacity = welcome ? 0.34 : 0.2;
      halo.current.scale.setScalar(0.92 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.8) * 0.05));
    }
  });

  return (
    <group position={[0, 1.84, 0.025]}>
      <pointLight color="#ffda83" intensity={1.4} distance={2.7} decay={2} />
      <mesh ref={star} geometry={geometry} scale={0.45} castShadow>
        <meshStandardMaterial color="#fff0bf" emissive="#ffc64a" emissiveIntensity={2.8} metalness={0.28} roughness={0.2} />
      </mesh>
      <mesh ref={halo} position={[0, 0, -0.035]} scale={0.55}>
        <sphereGeometry args={[0.24, 18, 14]} />
        <meshBasicMaterial color="#f5cb70" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  );
}

function RibbonBow({ position }) {
  const tailGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.035, 0.08);
    shape.lineTo(0.035, 0.08);
    shape.lineTo(0.045, -0.12);
    shape.lineTo(0, -0.085);
    shape.lineTo(-0.045, -0.12);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#a8753b",
    metalness: 0.38,
    roughness: 0.42,
    side: THREE.DoubleSide,
  }), []);

  return (
    <group position={position} scale={0.82}>
      <mesh position={[-0.075, 0.01, 0.02]} rotation={[0, 0, 0.2]} material={material}>
        <torusGeometry args={[0.075, 0.018, 7, 16]} />
      </mesh>
      <mesh position={[0.075, 0.01, 0.02]} rotation={[0, 0, -0.2]} material={material}>
        <torusGeometry args={[0.075, 0.018, 7, 16]} />
      </mesh>
      <mesh geometry={tailGeometry} position={[-0.035, -0.12, 0.01]} rotation={[0, 0, 0.14]} material={material} />
      <mesh geometry={tailGeometry} position={[0.035, -0.12, 0.01]} rotation={[0, 0, -0.14]} material={material} />
      <mesh position={[0, 0, 0.035]} material={material}>
        <sphereGeometry args={[0.032, 8, 6]} />
      </mesh>
    </group>
  );
}

function TreeRibbon() {
  const ribbon = useMemo(() => {
    const segments = 180;
    const halfWidth = 0.065;
    const left = [];
    const right = [];
    const vertices = [];
    const indices = [];
    const centerAt = (t) => {
      const angle = t * Math.PI * 2 * 3.5 + Math.PI / 2;
      const radius = 0.69 * (1 - t) + 0.14;
      return new THREE.Vector3(
        Math.cos(angle) * radius,
        0.18 + t * 1.52,
        Math.sin(angle) * radius,
      );
    };

    for (let index = 0; index <= segments; index += 1) {
      const t = index / segments;
      const center = centerAt(t);
      const tangent = centerAt(Math.min(1, t + 0.002)).sub(centerAt(Math.max(0, t - 0.002))).normalize();
      const radial = new THREE.Vector3(Math.cos(t * Math.PI * 2 * 3.5 + Math.PI / 2), 0, Math.sin(t * Math.PI * 2 * 3.5 + Math.PI / 2));
      const side = tangent.clone().cross(radial).normalize();
      const edgeLeft = center.clone().addScaledVector(side, halfWidth);
      const edgeRight = center.clone().addScaledVector(side, -halfWidth);
      left.push(edgeLeft);
      right.push(edgeRight);
      vertices.push(...edgeLeft.toArray(), ...edgeRight.toArray());
      if (index < segments) {
        const vertex = index * 2;
        indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const edges = [left, right].map((points) => new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      segments,
      0.007,
      5,
      false,
    ));
    return { geometry, edges };
  }, []);
  const ribbonMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#f5eddd",
    roughness: 0.48,
    metalness: 0.06,
    side: THREE.DoubleSide,
  }), []);
  const trimMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#dbb75e",
    metalness: 0.64,
    roughness: 0.3,
  }), []);

  return (
    <>
      <mesh geometry={ribbon.geometry} material={ribbonMaterial} castShadow />
      {ribbon.edges.map((geometry, index) => (
        <mesh key={index} geometry={geometry} material={trimMaterial} />
      ))}
      {[0.27, 0.58, 0.88].map((tier) => {
        const angle = Math.PI / 2;
        const radius = 0.69 * (1 - tier) + 0.16;
        return (
          <RibbonBow
            key={tier}
            position={[Math.cos(angle) * radius, 0.18 + tier * 1.52, Math.sin(angle) * radius + 0.03]}
          />
        );
      })}
    </>
  );
}

function Gifts() {
  return (
    <group>
      {[
        [-0.52, 0.14, 0.42, 0.34, 0.3, 0.34, "#dfba66"],
        [0.52, 0.15, 0.42, 0.38, 0.32, 0.36, "#f3efe5"],
        [0, 0.12, 0.7, 0.32, 0.25, 0.28, "#d5b66f"],
      ].map(([x, y, z, sx, sy, sz, color], index) => (
        <group key={index} position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={color} roughness={0.36} metalness={0.08} />
          </mesh>
          <mesh>
            <boxGeometry args={[sx * 0.14, sy + 0.025, sz + 0.025]} />
            <meshStandardMaterial color="#b63237" roughness={0.48} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[sz * 0.14, sy + 0.025, sx + 0.025]} />
            <meshStandardMaterial color="#b63237" roughness={0.48} />
          </mesh>
          <mesh position={[-0.045, sy / 2 + 0.04, 0]} rotation={[0, 0, 0.3]}>
            <torusGeometry args={[0.055, 0.014, 6, 14]} />
            <meshStandardMaterial color="#bd3539" roughness={0.42} />
          </mesh>
          <mesh position={[0.045, sy / 2 + 0.04, 0]} rotation={[0, 0, -0.3]}>
            <torusGeometry args={[0.055, 0.014, 6, 14]} />
            <meshStandardMaterial color="#bd3539" roughness={0.42} />
          </mesh>
          <mesh position={[0, sy / 2 + 0.04, 0.02]}>
            <sphereGeometry args={[0.025, 8, 6]} />
            <meshStandardMaterial color="#d9aa57" metalness={0.45} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ChristmasTree({ lowPower, welcome, reducedMotion }) {
  const tree = useRef();
  const foliage = useMemo(createFoliageGeometry, []);
  const foliageMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 0.94,
  }), []);

  useFrame((state) => {
    if (!tree.current) return;
    tree.current.rotation.y = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.15) * 0.025;
    tree.current.position.y = -0.08 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.65) * 0.025);
  });

  return (
    <group ref={tree} position={TREE_POSITION} scale={TREE_SCALE}>
      <mesh geometry={foliage} material={foliageMaterial} castShadow receiveShadow />
      <EvergreenBranches lowPower={lowPower} />
      <SnowBase lowPower={lowPower} />
      <Gifts />
      <TreeRibbon />
      <pointLight position={[0, 1.2, 0.35]} color="#efbd61" intensity={welcome ? 1.8 : 1.1} distance={3} />
      <Garland welcome={welcome} reducedMotion={reducedMotion} lowPower={lowPower} />
      <Ornaments lowPower={lowPower} />
      <TopStar welcome={welcome} reducedMotion={reducedMotion} />
    </group>
  );
}

function RiceBag({ position = [0, 0.32, 0.68], scale = 0.58, rotation = [0.03, -0.04, 0] }) {
  const texture = useTexture("/images/st25-me-gao.webp");
  const labelGeometry = useMemo(() => new THREE.PlaneGeometry(1.2, 1.82, 12, 20), []);
  const sackShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.57, -0.96);
    shape.quadraticCurveTo(-0.68, -0.9, -0.66, -0.72);
    shape.lineTo(-0.61, 0.72);
    shape.quadraticCurveTo(-0.62, 0.96, -0.46, 1);
    shape.lineTo(0.46, 1);
    shape.quadraticCurveTo(0.62, 0.96, 0.61, 0.72);
    shape.lineTo(0.66, -0.72);
    shape.quadraticCurveTo(0.68, -0.9, 0.57, -0.96);
    shape.closePath();
    return shape;
  }, []);
  const bodyGeometry = useMemo(() => new THREE.ExtrudeGeometry(sackShape, {
    depth: 0.16, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.035, bevelThickness: 0.045,
  }), [sackShape]);
  const labelMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: texture, roughness: 0.32, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.3, transparent: true,
  }), [texture]);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const position = labelGeometry.attributes.position;
    for (let index = 0; index < position.count; index += 1) {
      const x = position.getX(index);
      position.setZ(index, 0.035 * (1 - (x / 0.6) ** 2));
    }
    position.needsUpdate = true;
    labelGeometry.computeVertexNormals();
  }, [labelGeometry, texture]);

  return (
    <group position={position} scale={scale} rotation={rotation}>
      <mesh geometry={bodyGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial color="#2a6547" roughness={0.58} clearcoat={0.24} />
      </mesh>
      <mesh geometry={labelGeometry} material={labelMaterial} position={[0, 0, 0.205]} />
      <mesh position={[0, 0.96, 0.03]}>
        <torusGeometry args={[0.55, 0.025, 8, 32]} />
        <meshStandardMaterial color="#c6a755" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.95, 0.03]}>
        <torusGeometry args={[0.54, 0.025, 8, 32]} />
        <meshStandardMaterial color="#c6a755" roughness={0.6} />
      </mesh>
    </group>
  );
}

const REINDEER_POSITIONS = [
  [-0.66, 0, 0.55],
  [0.66, 0, 0.55],
  [-0.66, 0, 2.25],
  [0.66, 0, 2.25],
];

function attachAtRestOrientation(bone, accessory, offset) {
  if (!bone) return;
  bone.updateWorldMatrix(true, false);
  const worldRotation = bone.getWorldQuaternion(new THREE.Quaternion());
  const inverseRotation = worldRotation.clone().invert();
  accessory.position.copy(new THREE.Vector3(...offset).applyQuaternion(inverseRotation));
  accessory.quaternion.copy(inverseRotation);
  bone.add(accessory);
}

function addTube(parent, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 7, false), material);
  mesh.castShadow = true;
  parent.add(mesh);
}

function createReindeerAccessories(deer) {
  deer.updateMatrixWorld(true);
  const gold = new THREE.MeshStandardMaterial({
    color: "#e6b345",
    metalness: 0.62,
    roughness: 0.3,
    emissive: "#68420f",
    emissiveIntensity: 0.28,
  });
  const red = new THREE.MeshStandardMaterial({ color: "#bb2630", roughness: 0.34, metalness: 0.12 });
  const green = new THREE.MeshStandardMaterial({ color: "#285b38", roughness: 0.8 });
  const cream = new THREE.MeshStandardMaterial({ color: "#e8d8bd", roughness: 0.86 });
  const black = new THREE.MeshStandardMaterial({ color: "#211b18", roughness: 0.36 });
  const earMaterial = new THREE.MeshStandardMaterial({
    color: "#bd6a69",
    roughness: 0.8,
    emissive: "#542422",
    emissiveIntensity: 0.14,
  });
  const whiteUp = new THREE.Vector3(0, 1, 0);
  const head = new THREE.Group();

  addTube(head, [[-0.12, -0.01, 0], [-0.2, 0.04, 0], [-0.28, 0.17, 0], [-0.38, 0.3, 0], [-0.44, 0.42, 0]], 0.027, gold);
  addTube(head, [[0.12, -0.01, 0], [0.2, 0.04, 0], [0.28, 0.17, 0], [0.38, 0.3, 0], [0.44, 0.42, 0]], 0.027, gold);
  for (const side of [-1, 1]) {
    addTube(head, [[side * 0.22, 0.1, 0], [side * 0.28, 0.19, 0], [side * 0.27, 0.3, 0], [side * 0.3, 0.38, 0]], 0.018, gold);
    addTube(head, [[side * 0.32, 0.23, 0], [side * 0.4, 0.28, 0], [side * 0.42, 0.39, 0]], 0.016, gold);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), red);
    bell.position.set(side * 0.42, 0.35, 0.015);
    bell.castShadow = true;
    head.add(bell);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), earMaterial);
    ear.position.set(side * 0.205, 0.035, 0.015);
    ear.rotation.z = side * -0.18;
    ear.scale.set(0.075, 0.045, 0.12);
    head.add(ear);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), black);
  nose.position.set(0, -0.035, 0.24);
  nose.scale.set(0.055, 0.045, 0.065);
  head.add(nose);
  attachAtRestOrientation(deer.getObjectByName("head"), head, [0, 0, 0]);

  const neck = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.027, 7, 24), green);
  ring.rotation.x = Math.PI / 2;
  neck.add(ring);
  const leaves = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.12, 5), green, 9);
  const leafDummy = new THREE.Object3D();
  const leafDirection = new THREE.Vector3();
  for (let index = 0; index < 9; index += 1) {
    const angle = (index / 9) * Math.PI * 2;
    leafDummy.position.set(Math.cos(angle) * 0.15, 0, Math.sin(angle) * 0.15);
    leafDirection.set(Math.cos(angle) * 0.45, 0.75, Math.sin(angle) * 0.45).normalize();
    leafDummy.quaternion.setFromUnitVectors(whiteUp, leafDirection);
    leafDummy.updateMatrix();
    leaves.setMatrixAt(index, leafDummy.matrix);
  }
  neck.add(leaves);

  const berries = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 9, 7), red, 6);
  for (let index = 0; index < 6; index += 1) {
    const angle = -1.2 + index * 0.48;
    leafDummy.position.set(Math.sin(angle) * 0.17, -0.015, Math.cos(angle) * 0.17);
    leafDummy.scale.setScalar(1);
    leafDummy.updateMatrix();
    berries.setMatrixAt(index, leafDummy.matrix);
  }
  neck.add(berries);
  const collarBell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), gold);
  collarBell.position.set(0, -0.055, 0.18);
  neck.add(collarBell);
  attachAtRestOrientation(deer.getObjectByName("neck"), neck, [0, -0.08, 0.04]);

  const bib = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), cream);
  bib.position.set(0, 0, 0.13);
  bib.scale.set(0.15, 0.22, 0.055);
  const chest = new THREE.Group();
  chest.add(bib);
  attachAtRestOrientation(deer.getObjectByName("chest"), chest, [0, -0.04, 0.09]);
}

function AnimatedReindeer({ position, phase, flying, gaitSpeed, extendLoader }) {
  const { scene: source, animations } = useGLTF("/models/reindeer-lod1.glb", true, true, extendLoader);
  const deer = useMemo(() => {
    const clone = cloneSkeleton(source);
    clone.traverse((object) => {
      if (!object.isSkinnedMesh || !object.material) return;
      object.material = object.material.clone();
      object.material.color.set("#f4d3a4");
      object.material.emissive.set("#55361c");
      object.material.emissiveIntensity = 0.24;
      object.material.roughness = 0.78;
    });
    createReindeerAccessories(clone);
    return clone;
  }, [source]);
  const rig = useRef();
  const { actions } = useAnimations(animations, rig);

  useEffect(() => {
    const idle = actions.idle;
    const trot = actions.trot;
    if (flying && trot) {
      idle?.fadeOut(0.24);
      trot.reset();
      trot.time = phase * trot.getClip().duration;
      trot.setLoop(THREE.LoopRepeat, Infinity);
      trot.setEffectiveTimeScale(0.9);
      trot.fadeIn(0.24).play();
      return;
    }
    trot?.fadeOut(0.24);
    if (idle) idle.reset().fadeIn(0.24).play();
  }, [actions, flying, phase]);

  useFrame(() => {
    if (actions.trot && flying) actions.trot.setEffectiveTimeScale(gaitSpeed.current);
  });

  return (
    <group position={position} scale={REINDEER_SCALE}>
      <group ref={rig}>
        <primitive object={deer} />
      </group>
    </group>
  );
}

function ReindeerTeam({ flying, gaitSpeed, extendLoader }) {
  return (
    <group position={[0, -0.43, 0]}>
      <pointLight position={[0, 1.15, 1.1]} color="#ffe0b6" intensity={2.2} distance={7} decay={2} />
      {REINDEER_POSITIONS.map((position, index) => (
        <AnimatedReindeer
          key={index}
          position={position}
          phase={index * 0.19}
          flying={flying}
          gaitSpeed={gaitSpeed}
          extendLoader={extendLoader}
        />
      ))}
    </group>
  );
}

function Sleigh({ santa, santaOffset, santaScale, reducedMotion }) {
  const runners = useMemo(() => [-1, 1].map((side) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, -0.43, 1.12),
      new THREE.Vector3(side * 0.62, -0.43, -1.15),
      new THREE.Vector3(side * 0.62, -0.27, -1.47),
      new THREE.Vector3(side * 0.62, -0.08, -1.28),
    ]),
    24,
    0.04,
    8,
    false,
  )), []);
  const reins = useMemo(() => REINDEER_POSITIONS.map(([x, , z]) => {
    const side = Math.sign(x);
    const startX = side * 0.28 + (z > 1 ? side * 0.06 : -side * 0.06);
    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(startX, 1.05, 0.16),
        new THREE.Vector3(startX, 1, 0.88),
        new THREE.Vector3(x, 0.48, z + 2.05),
        new THREE.Vector3(x, 0.22, z + 2.45),
      ]),
      20,
      0.014,
      6,
      false,
    );
  }), []);

  return (
    <group position={[0, 0, -2.15]}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.34, 0.16, 2.15]} />
        <meshStandardMaterial color="#a53235" roughness={0.42} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.66, 0.76, -0.02]} castShadow>
          <boxGeometry args={[0.1, 0.82, 2.1]} />
          <meshStandardMaterial color="#852a31" roughness={0.46} />
        </mesh>
      ))}
      <mesh position={[0, 0.76, 1.02]} castShadow>
        <boxGeometry args={[1.34, 0.82, 0.1]} />
        <meshStandardMaterial color="#b53a37" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.83, -0.64]} castShadow>
        <boxGeometry args={[1.1, 0.12, 0.48]} />
        <meshStandardMaterial color="#67402f" roughness={0.84} />
      </mesh>
      {runners.map((geometry, index) => (
        <mesh key={index} geometry={geometry} castShadow>
          <meshStandardMaterial color="#d9b45e" metalness={0.56} roughness={0.34} />
        </mesh>
      ))}
      {reins.map((geometry, index) => (
        <mesh key={index} geometry={geometry} castShadow>
          <meshStandardMaterial color="#dfc58c" roughness={0.76} />
        </mesh>
      ))}
      <RiceBag position={[-0.3, 0.88, -0.18]} scale={0.46} rotation={[0.02, -0.14, -0.04]} />
      <RiceBag position={[0.3, 0.88, -0.18]} scale={0.46} rotation={[-0.02, 0.14, 0.04]} />
      <RiceBag position={[0, 0.91, -0.58]} scale={0.43} />
      <group position={[0, 0.48, 0.03]}>
        <group position={santaOffset} scale={santaScale}>
          <primitive object={santa} />
        </group>
      </group>
      <group position={[0.18, 1.05, 0.18]}>
        <WavingArm reducedMotion={reducedMotion} />
      </group>
    </group>
  );
}

function WavingArm({ reducedMotion }) {
  const arm = useRef();
  useFrame((state) => {
    if (!arm.current) return;
    arm.current.rotation.z = -0.38 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 3.1) * 0.18);
    arm.current.rotation.x = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.8) * 0.1;
  });

  return (
    <group ref={arm}>
      <mesh position={[0.19, 0.28, 0]} rotation={[0, 0, -0.3]} castShadow>
        <capsuleGeometry args={[0.12, 0.38, 4, 8]} />
        <meshStandardMaterial color="#a82d32" roughness={0.76} />
      </mesh>
      <mesh position={[0.31, 0.48, 0]}>
        <cylinderGeometry args={[0.115, 0.125, 0.13, 12]} />
        <meshStandardMaterial color="#f3eadc" roughness={0.86} />
      </mesh>
      <mesh position={[0.33, 0.63, 0]}>
        <sphereGeometry args={[0.14, 14, 10]} />
        <meshStandardMaterial color="#f1dfca" roughness={0.82} />
      </mesh>
    </group>
  );
}

function MagicTrail({ lowPower, welcome, reducedMotion }) {
  const trail = useRef();
  const count = lowPower ? (welcome ? 72 : 56) : (welcome ? 128 : 104);
  const points = useMemo(() => {
    const random = seededRandom(935);
    return Array.from({ length: count }, () => ({
      angle: random() * Math.PI * 2,
      radius: 0.16 + random() * 0.64,
      height: (random() - 0.5) * 1.25,
      phase: random() * Math.PI * 2,
      length: 0.55 + random() * 1.6,
    }));
  }, [count]);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 6, 5), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#ffe29b", emissive: "#e0a634", emissiveIntensity: 1.3, roughness: 0.32,
  }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state) => {
    if (!trail.current) return;
    material.emissiveIntensity = welcome ? 2.2 : 1.3;
    points.forEach((point, index) => {
      const angle = point.angle + state.clock.elapsedTime * (reducedMotion ? 0.12 : 0.85) + point.phase;
      dummy.position.set(
        Math.cos(angle) * point.radius,
        point.height + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2 + point.phase) * 0.12),
        -point.length + Math.sin(angle) * 0.24,
      );
      const size = 0.018 + (index % 4) * 0.003;
      dummy.scale.set(size, size * 2.2, size);
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      trail.current.setMatrixAt(index, dummy.matrix);
    });
    trail.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={trail} args={[geometry, material, count]} frustumCulled={false} />;
}

function makeDeliveryRoute() {
  return new THREE.CatmullRomCurve3([
    [4.2, 0.3, 2.2],
    [1, 1.4, 5.2],
    [-2.8, 3.4, 4],
    [-4.3, 4, -5],
    [-3.8, 4.2, -7.6],
    [1.5, 4.4, -8],
    [4.2, 3.4, -4],
    [4.3, 1.4, 1],
  ].map((point) => new THREE.Vector3(...point)), true, "centripetal");
}

function SantaDelivery({ reducedMotion, welcome, lowPower, cameraFocus, extendReindeerLoader }) {
  const { scene: source } = useGLTF("/models/santa.glb");
  const santa = useMemo(() => cloneSkeleton(source), [source]);
  const root = useRef();
  const running = useRef(false);
  const previousYaw = useRef(null);
  const fitted = useMemo(() => {
    const bounds = new THREE.Box3().setFromObject(santa);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1.34 / size.y;
    return { scale, offset: [-center.x * scale, -bounds.min.y * scale, -center.z * scale] };
  }, [santa]);
  const route = useMemo(makeDeliveryRoute, []);
  const landedTangent = useMemo(() => route.getTangentAt(0), [route]);
  const routeLength = useMemo(() => route.getLength(), [route]);
  const position = useMemo(() => new THREE.Vector3(), []);
  const tangent = useMemo(() => new THREE.Vector3(), []);
  const gaitSpeed = useRef(0);
  const flightDuration = 24;
  const cycleDuration = 34;
  const [flying, setFlying] = useState(false);

  useFrame((state, delta) => {
    if (!root.current) return;
    const elapsed = reducedMotion ? 0 : state.clock.elapsedTime;
    const cycleTime = elapsed % cycleDuration;
    const flightProgress = Math.min(cycleTime / flightDuration, 1);
    const routeProgress = 0.5 - Math.cos(flightProgress * Math.PI) * 0.5;
    const isFlying = cycleTime < flightDuration && flightProgress > 0.025 && flightProgress < 0.975;
    gaitSpeed.current = isFlying
      ? (routeLength * Math.PI * Math.sin(flightProgress * Math.PI) / (2 * flightDuration))
        / (3.2 * REINDEER_SCALE * 0.88)
      : 0;

    if (running.current !== isFlying) {
      running.current = isFlying;
      setFlying(isFlying);
    }

    route.getPointAt(routeProgress, position);
    route.getTangentAt(routeProgress, tangent);
    if (isFlying) {
      position.y += Math.sin(routeProgress * Math.PI) * Math.sin(elapsed * 6) * 0.055;
    }
    root.current.position.copy(position);
    cameraFocus.current.copy(position);

    const routeYaw = Math.atan2(tangent.x, tangent.z);
    const landedYaw = Math.atan2(landedTangent.x, landedTangent.z);
    const yaw = isFlying ? routeYaw : landedYaw;
    if (previousYaw.current === null) previousYaw.current = yaw;
    const yawDelta = Math.atan2(
      Math.sin(routeYaw - previousYaw.current),
      Math.cos(routeYaw - previousYaw.current),
    );
    const turnRate = delta > 0 ? yawDelta / delta : 0;
    previousYaw.current = routeYaw;
    const bank = isFlying ? THREE.MathUtils.clamp(-turnRate * 0.018, -0.13, 0.13) : 0;
    const horizontalSpeed = Math.hypot(tangent.x, tangent.z);
    const pitch = isFlying ? -Math.atan2(tangent.y, horizontalSpeed) : 0;
    const rotation = root.current.rotation;
    const angleDelta = Math.atan2(Math.sin(yaw - rotation.y), Math.cos(yaw - rotation.y));
    rotation.y += angleDelta * Math.min(1, delta * 4.5);
    rotation.x = THREE.MathUtils.damp(rotation.x, pitch, 4, delta);
    rotation.z = THREE.MathUtils.damp(rotation.z, bank, 5, delta);
    root.current.scale.setScalar(0.88);
  });

  return (
    <group ref={root}>
      <ReindeerTeam flying={flying} gaitSpeed={gaitSpeed} extendLoader={extendReindeerLoader} />
      <Sleigh santa={santa} santaOffset={fitted.offset} santaScale={fitted.scale} reducedMotion={reducedMotion} />
      <MagicTrail lowPower={lowPower} welcome={welcome} reducedMotion={reducedMotion} />
    </group>
  );
}

function makeTextTargets(text = "", count) {
  if (typeof document === "undefined") return [];
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  canvas.height = 160;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "bold 43px Georgia, serif";
  const lines = text.split("\n").slice(0, 2);
  lines.forEach((line, index) => context.fillText(line, canvas.width / 2, lines.length === 1 ? 80 : 48 + index * 64, 880));
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const positions = [];
  for (let y = 0; y < canvas.height; y += 4) {
    for (let x = 0; x < canvas.width; x += 4) {
      if (pixels[(y * canvas.width + x) * 4 + 3] > 100) positions.push([x, y]);
    }
  }
  if (!positions.length) return [];
  const random = seededRandom(text.length * 971);
  const width = Math.min(7.5, Math.max(4.5, (window.innerWidth / 390) * 6.1));
  return Array.from({ length: count }, () => {
    const [x, y] = positions[Math.floor(random() * positions.length)];
    return [
      ((x / canvas.width) - 0.5) * width,
      -0.88 + (0.5 - y / canvas.height) * 0.78,
      3.6,
    ];
  });
}

function WishParticles({ text, lowPower, reducedMotion }) {
  const mesh = useRef();
  const count = lowPower ? 140 : 240;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const particles = useMemo(() => {
    const random = seededRandom(129);
    return Array.from({ length: count }, () => ({
      angle: random() * Math.PI * 2,
      radius: 1 + random() * 3,
      height: 1.2 + random() * 4.3,
      phase: random() * Math.PI * 2,
    }));
  }, [count]);
  const [targets, setTargets] = useState([]);
  const startedAt = useRef(0);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 6, 5), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#f8dd98", emissive: "#cb9032", emissiveIntensity: 0.8, roughness: 0.36,
  }), []);

  useEffect(() => {
    setTargets(makeTextTargets(text || "", count));
    startedAt.current = performance.now();
  }, [count, text]);

  useFrame((state) => {
    if (!mesh.current || !targets.length) return;
    const blend = reducedMotion ? 1 : THREE.MathUtils.smoothstep((performance.now() - startedAt.current) / 1000, 0.1, 2.2);
    particles.forEach((particle, index) => {
      const angle = particle.angle + (reducedMotion ? 0 : state.clock.elapsedTime * 0.38) + particle.phase;
      const startX = Math.cos(angle) * particle.radius;
      const startY = particle.height + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.6 + particle.phase) * 0.2);
      const startZ = -1.1 + Math.sin(angle) * 1.1;
      const target = targets[index];
      dummy.position.set(
        THREE.MathUtils.lerp(startX, target[0], blend),
        THREE.MathUtils.lerp(startY, target[1], blend),
        THREE.MathUtils.lerp(startZ, target[2], blend),
      );
      dummy.scale.set(0.012, 0.035, 0.012);
      dummy.rotation.set(0.2, angle, 0.4);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return text && targets.length
    ? <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />
    : null;
}

function Snowfall({ lowPower, welcome, reducedMotion }) {
  const mesh = useRef();
  const count = lowPower ? 170 : 320;
  const flakes = useMemo(() => {
    const random = seededRandom(151);
    return Array.from({ length: count }, (_, index) => ({
      x: (random() - 0.5) * 24,
      y: random() * 13,
      z: (index % 3 - 1) * 5 + random() * 2 - 1,
      speed: 0.35 + random() * 0.75,
      drift: random() * Math.PI * 2,
      size: 0.02 + random() * (index % 3 === 0 ? 0.052 : 0.034),
    }));
  }, [count]);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 5, 4), []);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: "#fff4df", transparent: true, opacity: 0.62 }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (!mesh.current) return;
    flakes.forEach((flake, index) => {
      if (!reducedMotion) flake.y -= flake.speed * Math.min(delta, 0.04) * (welcome ? 1.25 : 1);
      if (flake.y < -0.5) flake.y = 12.5;
      const drift = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.35 + flake.drift) * 0.32;
      dummy.position.set(flake.x + drift, flake.y, flake.z);
      dummy.scale.setScalar(flake.size);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}

function World({ lowPower, reducedMotion, welcome, text }) {
  const { camera, scene, gl } = useThree();
  const ambient = useRef();
  const cameraFocus = useRef(new THREE.Vector3(4.3, 0.35, 2.2));
  const ktx2Loader = useMemo(
    () => new KTX2Loader().setTranscoderPath("/basis/").detectSupport(gl),
    [gl],
  );
  const extendReindeerLoader = useMemo(
    () => (loader) => loader.setKTX2Loader(ktx2Loader),
    [ktx2Loader],
  );

  useEffect(() => {
    camera.position.set(0, 4.7, 20);
    camera.lookAt(0, 2.15, -1.4);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.12;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.fog = new THREE.Fog("#14243a", 26, 52);
  }, [camera, gl, scene]);

  useFrame((state, delta) => {
    if (ambient.current) {
      ambient.current.intensity = THREE.MathUtils.damp(ambient.current.intensity, welcome ? 0.95 : 0.72, 1.8, delta);
    }
    const targetX = reducedMotion ? 0 : cameraFocus.current.x * 0.35;
    const targetY = 4.7 + (reducedMotion ? 0 : cameraFocus.current.y * 0.035);
    const targetZ = 20 + (reducedMotion ? 0 : cameraFocus.current.z * 0.04);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 0.28, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 0.28, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 0.28, delta);
    camera.lookAt(
      reducedMotion ? 0 : cameraFocus.current.x * 0.5,
      2.15,
      -1.4 + (reducedMotion ? 0 : cameraFocus.current.z * 0.04),
    );
  });

  return (
    <>
      <color attach="background" args={["#111d35"]} />
      <ambientLight ref={ambient} intensity={0.78} color="#c7d7e8" />
      <directionalLight
        position={[-6, 9, 5]}
        intensity={2.2}
        color="#ffedc7"
        castShadow
        shadow-mapSize-width={lowPower ? 384 : 768}
        shadow-mapSize-height={lowPower ? 384 : 768}
        shadow-radius={lowPower ? 3 : 5}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-6.3, 6.7, -12]} color="#b4d2ff" intensity={1.35} distance={20} />
      <pointLight position={[0, 4.3, 2]} color="#f3c96b" intensity={welcome ? 2 : 0.95} distance={11} />
      <Sky lowPower={lowPower} reducedMotion={reducedMotion} />
      <Suspense fallback={null}>
        <ChristmasTree lowPower={lowPower} welcome={welcome} reducedMotion={reducedMotion} />
      </Suspense>
      <Suspense fallback={null}>
        <SantaDelivery
          cameraFocus={cameraFocus}
          extendReindeerLoader={extendReindeerLoader}
          lowPower={lowPower}
          reducedMotion={reducedMotion}
          welcome={welcome}
        />
        <WishParticles text={text} lowPower={lowPower} reducedMotion={reducedMotion} />
      </Suspense>
      <Snowfall lowPower={lowPower} welcome={welcome} reducedMotion={reducedMotion} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom intensity={lowPower ? (welcome ? 0.5 : 0.38) : welcome ? 0.82 : 0.62} luminanceThreshold={0.74} luminanceSmoothing={0.24} mipmapBlur />
        <Vignette eskil offset={0.16} darkness={0.57} />
      </EffectComposer>
    </>
  );
}

function WebGLFallback() {
  return (
    <div className="webgl-fallback" role="status">
      <p>Thiết bị chưa hỗ trợ cảnh 3D. Lời chúc vẫn hiển thị bên dưới.</p>
    </div>
  );
}

export default function FilmCanvas({ lowPower, reducedMotion, welcome, text }) {
  const [pixelRatio, setPixelRatio] = useState(1);
  const [fieldOfView, setFieldOfView] = useState(40);

  useEffect(() => {
    const updateQuality = () => {
      const deviceMemory = navigator.deviceMemory || 4;
      const limitedDevice = navigator.hardwareConcurrency <= 4
        || deviceMemory <= 4
        || window.matchMedia("(max-width: 700px)").matches;
      setPixelRatio(Math.min(window.devicePixelRatio || 1, limitedDevice ? 1.15 : 1.55));
      setFieldOfView(window.innerWidth / window.innerHeight < 0.72 ? 49 : 35);
    };
    updateQuality();
    window.addEventListener("resize", updateQuality);
    return () => window.removeEventListener("resize", updateQuality);
  }, []);

  return (
    <div className="film-canvas" aria-label="Cảnh Giáng Sinh 3D: ông già Noel cưỡi tuần lộc kéo xe chở bao gạo">
      <Canvas
        camera={{ position: [0, 4.7, 20], fov: fieldOfView, near: 0.1, far: 100 }}
        dpr={pixelRatio}
        shadows
        gl={{ antialias: pixelRatio > 1, alpha: false, powerPreference: "high-performance", stencil: false }}
        fallback={<WebGLFallback />}
      >
        <World lowPower={lowPower} reducedMotion={reducedMotion} welcome={welcome} text={text} />
      </Canvas>
    </div>
  );
}
