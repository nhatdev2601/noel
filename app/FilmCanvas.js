"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";

const TREE_POSITION = [0, -0.08, -1.7];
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
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#697b91" roughness={0.94} />
      </mesh>
      {[-12, -6, 1, 8].map((x, index) => (
        <mesh key={x} position={[x, 0.15 + (index % 2) * 0.08, -10 - index]} scale={[4.5, 0.55, 2.6]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color={index % 2 ? "#243b52" : "#1d314a"} roughness={1} />
        </mesh>
      ))}
    </>
  );
}

function createFoliage(lowPower) {
  const random = seededRandom(1057);
  const needles = [];
  const tiers = 10;
  for (let tier = 0; tier < tiers; tier += 1) {
    const y = 0.48 + tier * 0.43;
    const radius = 1.55 * (1 - tier / 10.4) + 0.1;
    const count = lowPower ? 62 : 104;
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + tier * 0.24;
      const radial = radius * (0.78 + random() * 0.32);
      needles.push({
        x: Math.cos(angle) * radial,
        y: y + (random() - 0.5) * 0.24,
        z: Math.sin(angle) * radial,
        angle,
        length: 0.32 + random() * 0.28,
        size: 0.75 + random() * 0.55,
        green: random(),
      });
    }
  }
  return needles;
}

function Foliage({ lowPower }) {
  const mesh = useRef();
  const needles = useMemo(() => createFoliage(lowPower), [lowPower]);
  const geometry = useMemo(() => new THREE.ConeGeometry(0.075, 0.62, 5), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#d7e3c9",
    vertexColors: true,
    roughness: 0.82,
    emissive: "#193c2a",
    emissiveIntensity: 0.28,
  }), []);

  useEffect(() => {
    if (!mesh.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    needles.forEach((needle, index) => {
      const direction = new THREE.Vector3(Math.cos(needle.angle) * 0.75, -0.62, Math.sin(needle.angle) * 0.75).normalize();
      dummy.position.set(needle.x, needle.y, needle.z);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      dummy.scale.set(needle.size, needle.length, needle.size);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
      color.set(needle.green > 0.72 ? "#729963" : needle.green > 0.36 ? "#4f8057" : "#386a49");
      mesh.current.setColorAt(index, color);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [needles]);

  return <instancedMesh ref={mesh} args={[geometry, material, needles.length]} castShadow receiveShadow />;
}

function buildSpiral(turns, height, radius, count) {
  const points = [];
  for (let index = 0; index <= count; index += 1) {
    const t = index / count;
    const angle = t * Math.PI * 2 * turns;
    const r = radius * (1 - t) + 0.1;
    points.push(new THREE.Vector3(Math.cos(angle) * r, 0.48 + t * height, Math.sin(angle) * r));
  }
  return new THREE.CatmullRomCurve3(points);
}

function Wheat({ lowPower }) {
  const count = lowPower ? 8 : 12;
  const lines = useMemo(() => Array.from({ length: count }, (_, index) => {
    const curve = buildSpiral(1.7, 4.1, 1.3, 90);
    curve.points.forEach((point) => {
      const angle = (index / count) * Math.PI * 2;
      const x = point.x;
      const z = point.z;
      point.x = x * Math.cos(angle) - z * Math.sin(angle);
      point.z = x * Math.sin(angle) + z * Math.cos(angle);
    });
    return curve;
  }), [count]);
  const geometries = useMemo(() => lines.map((curve) => new THREE.TubeGeometry(curve, 90, 0.012, 5, false)), [lines]);
  const grainCount = count * 30;
  const grains = useRef();
  const grainGeometry = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);
  const grainMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#f5d477",
    emissive: "#a9731e",
    emissiveIntensity: 0.25,
    roughness: 0.42,
  }), []);

  useEffect(() => {
    if (!grains.current) return;
    const dummy = new THREE.Object3D();
    let instance = 0;
    lines.forEach((curve) => {
      for (let index = 0; index < 30; index += 1) {
        const t = 0.08 + index / 32;
        const point = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        const side = new THREE.Vector3(-tangent.z, 0.18, tangent.x).normalize();
        dummy.position.copy(point).addScaledVector(side, index % 2 ? 0.045 : -0.045);
        dummy.rotation.set(0.25, Math.atan2(tangent.x, tangent.z), index % 2 ? 0.48 : -0.48);
        dummy.scale.set(0.018, 0.06, 0.018);
        dummy.updateMatrix();
        grains.current.setMatrixAt(instance, dummy.matrix);
        instance += 1;
      }
    });
    grains.current.instanceMatrix.needsUpdate = true;
  }, [lines]);

  return (
    <group>
      {geometries.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <meshStandardMaterial color={index % 2 ? "#c89b49" : "#edc66d"} roughness={0.5} metalness={0.12} />
        </mesh>
      ))}
      <instancedMesh ref={grains} args={[grainGeometry, grainMaterial, grainCount]} />
    </group>
  );
}

function Garland({ welcome, reducedMotion, lowPower }) {
  const bulbs = useRef();
  const count = lowPower ? 100 : 168;
  const geometry = useMemo(() => new THREE.SphereGeometry(0.045, 8, 6), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: "#ffe8a2",
    emissive: "#ffbc42",
    emissiveIntensity: 1.3,
    roughness: 0.22,
  }), []);

  useEffect(() => {
    if (!bulbs.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let index = 0; index < count; index += 1) {
      const t = index / count;
      const angle = t * Math.PI * 2 * 3.2;
      const radius = 1.38 * (1 - t) + 0.12;
      dummy.position.set(Math.cos(angle) * radius, 0.5 + t * 4.15, Math.sin(angle) * radius);
      dummy.scale.setScalar(index % 5 === 0 ? 1.25 : 0.88);
      dummy.updateMatrix();
      bulbs.current.setMatrixAt(index, dummy.matrix);
      color.set(index % 3 === 0 ? "#fff2c2" : index % 3 === 1 ? "#f5c95f" : "#eab74e");
      bulbs.current.setColorAt(index, color);
    }
    bulbs.current.instanceMatrix.needsUpdate = true;
    if (bulbs.current.instanceColor) bulbs.current.instanceColor.needsUpdate = true;
  }, [count]);

  useFrame((state) => {
    material.emissiveIntensity = (welcome ? 2 : 1.3) + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.8) * 0.22);
    if (bulbs.current && !reducedMotion) bulbs.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.03;
  });

  return <instancedMesh ref={bulbs} args={[geometry, material, count]} />;
}

function Ornaments({ lowPower }) {
  const gold = useRef();
  const red = useRef();
  const silver = useRef();
  const counts = lowPower ? [18, 18, 18] : [30, 30, 30];
  const geometry = useMemo(() => new THREE.SphereGeometry(0.12, 14, 10), []);
  const materials = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: "#e5bd62", metalness: 0.78, roughness: 0.2, emissive: "#6b4512", emissiveIntensity: 0.12 }),
    new THREE.MeshStandardMaterial({ color: "#a93639", metalness: 0.42, roughness: 0.22 }),
    new THREE.MeshStandardMaterial({ color: "#dfe6e9", metalness: 0.8, roughness: 0.18 }),
  ], []);
  const refs = [gold, red, silver];

  useEffect(() => {
    const random = seededRandom(782);
    refs.forEach((ref, colorIndex) => {
      if (!ref.current) return;
      const dummy = new THREE.Object3D();
      for (let index = 0; index < counts[colorIndex]; index += 1) {
        const tier = (index + random() * 0.5) / counts[colorIndex];
        const angle = random() * Math.PI * 2;
        const radius = (1.35 * (1 - tier) + 0.12) * (0.78 + random() * 0.18);
        dummy.position.set(Math.cos(angle) * radius, 0.64 + tier * 4.0, Math.sin(angle) * radius);
        dummy.scale.setScalar(0.68 + random() * 0.65);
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

function SnowCaps({ lowPower }) {
  const mesh = useRef();
  const count = lowPower ? 38 : 64;
  const spots = useMemo(() => {
    const random = seededRandom(820);
    return Array.from({ length: count }, (_, index) => {
      const tier = random() * 0.88;
      const angle = (index / count) * Math.PI * 2 * 2.2 + random() * 0.6;
      const radius = (1.38 * (1 - tier) + 0.12) * (0.8 + random() * 0.2);
      return [Math.cos(angle) * radius, 0.72 + tier * 3.82, Math.sin(angle) * radius, 0.11 + random() * 0.09];
    });
  }, [count]);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 8, 6), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e5edf0", roughness: 0.95 }), []);

  useEffect(() => {
    if (!mesh.current) return;
    const dummy = new THREE.Object3D();
    spots.forEach(([x, y, z, size], index) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(size * 1.8, size * 0.45, size * 1.1);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [spots]);

  return <instancedMesh ref={mesh} args={[geometry, material, count]} />;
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
    return new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.025, bevelThickness: 0.03 });
  }, []);

  useFrame((state) => {
    if (star.current && !reducedMotion) {
      star.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.38) * 0.16;
      star.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
    }
    if (halo.current) halo.current.material.opacity = welcome ? 0.34 : 0.2;
  });

  return (
    <group position={[0, 4.95, 0]}>
      <mesh ref={star} geometry={geometry} castShadow>
        <meshStandardMaterial color="#ffe7a7" emissive="#ffc64a" emissiveIntensity={2.2} metalness={0.38} roughness={0.2} />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.38, 18, 14]} />
        <meshBasicMaterial color="#f5cb70" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Gifts() {
  return (
    <group>
      {[
        [-1.05, 0.34, 1.08, 0.9, 0.72, 0.78, "#9e3b39"],
        [1.05, 0.36, 1.02, 0.98, 0.76, 0.82, "#315d4a"],
        [0, 0.27, 1.7, 0.8, 0.62, 0.72, "#a97846"],
      ].map(([x, y, z, sx, sy, sz, color], index) => (
        <group key={index} position={[x, y, z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[sx, sy, sz]} />
            <meshStandardMaterial color={color} roughness={0.36} metalness={0.08} />
          </mesh>
          <mesh>
            <boxGeometry args={[sx * 0.13, sy + 0.02, sz + 0.02]} />
            <meshStandardMaterial color="#e5c573" metalness={0.48} roughness={0.3} />
          </mesh>
          <mesh position={[0, sy / 2 + 0.04, 0]}>
            <torusGeometry args={[0.15, 0.025, 8, 18]} />
            <meshStandardMaterial color="#f5dfa4" metalness={0.34} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ChristmasTree({ lowPower, welcome, reducedMotion }) {
  const tree = useRef();
  const trunk = useMemo(() => new THREE.CylinderGeometry(0.11, 0.2, 0.7, 10), []);
  useFrame((state) => {
    if (!tree.current) return;
    tree.current.rotation.y = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.15) * 0.025;
    tree.current.position.y = -0.08 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.65) * 0.025);
    tree.current.scale.set(0.86, 1.24, 0.86);
  });

  return (
    <group ref={tree} position={TREE_POSITION}>
      <pointLight position={[0, 2.8, 0.45]} color="#efbd61" intensity={welcome ? 2.6 : 1.5} distance={8} />
      <Foliage lowPower={lowPower} />
      <Wheat lowPower={lowPower} />
      <Garland welcome={welcome} reducedMotion={reducedMotion} lowPower={lowPower} />
      <Ornaments lowPower={lowPower} />
      <SnowCaps lowPower={lowPower} />
      <TopStar welcome={welcome} reducedMotion={reducedMotion} />
      <Gifts />
      <mesh geometry={trunk} position={[0, 0.28, 0]} castShadow>
        <meshStandardMaterial color="#69422b" roughness={0.94} />
      </mesh>
    </group>
  );
}

function RiceBag() {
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
    <group position={[0, 0.32, 0.68]} scale={0.58} rotation={[0.03, -0.04, 0]}>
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

function WavingArm({ reducedMotion }) {
  const arm = useRef();
  useFrame((state) => {
    if (!arm.current) return;
    arm.current.rotation.z = -0.38 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 3.1) * 0.18);
    arm.current.rotation.x = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.8) * 0.1;
  });

  return (
    <group ref={arm} position={[0.36, 1.02, 0.72]}>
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

function SantaOrbit({ reducedMotion, welcome, lowPower }) {
  const { scene: source } = useGLTF("/models/santa.glb");
  const santa = useMemo(() => cloneSkeleton(source), [source]);
  const root = useRef();
  const sack = useRef();
  const fitted = useMemo(() => {
    const bounds = new THREE.Box3().setFromObject(santa);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1.8 / size.y;
    return { scale, offset: [-center.x * scale, -bounds.min.y * scale, -center.z * scale] };
  }, [santa]);
  const angle = useRef(0);
  const camera = useThree((state) => state.camera);
  const temp = useMemo(() => new THREE.Vector3(), []);
  const homeDirection = useMemo(() => new THREE.Vector3(), []);
  const cameraDirection = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    if (!root.current) return;
    const speed = reducedMotion ? 0.1 : welcome ? 0.82 : 0.25;
    angle.current += Math.min(delta, 0.04) * speed;
    const theta = angle.current;
    const zRadius = 4.0;
    const z = TREE_POSITION[2] + Math.sin(theta) * zRadius;
    const visibleHalfWidth = Math.max(1.8, (camera.position.z - z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const xRadius = THREE.MathUtils.clamp(visibleHalfWidth - 1, 0.85, 4.05);
    const x = Math.cos(theta) * xRadius;
    const y = 2.62 + Math.sin(theta * 2.1) * 0.52 + Math.sin(state.clock.elapsedTime * 3.3) * 0.065;
    root.current.position.set(x, y, z);
    const tangentX = -xRadius * Math.sin(theta);
    const tangentZ = zRadius * Math.cos(theta);
    let yaw = Math.atan2(tangentX, tangentZ);
    temp.set(camera.position.x - x, 0, camera.position.z - z).normalize();
    const cameraYaw = Math.atan2(temp.x, temp.z);
    const faceCamera = Math.pow(Math.max(0, Math.sin(state.clock.elapsedTime * 0.36 + 0.8)), 8) * 0.92;
    cameraDirection.set(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    homeDirection.set(Math.sin(yaw), 0, Math.cos(yaw)).lerp(cameraDirection, faceCamera).normalize();
    yaw = Math.atan2(homeDirection.x, homeDirection.z);
    root.current.rotation.y = yaw;
    root.current.rotation.z = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.1) * 0.035;
    const depthScale = THREE.MathUtils.mapLinear(z, TREE_POSITION[2] - zRadius, TREE_POSITION[2] + zRadius, 0.7, 0.94);
    root.current.scale.setScalar(depthScale);
    if (sack.current) {
      sack.current.rotation.z = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2.6) * 0.018;
      sack.current.position.y = 0.32 + (reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 2.5) * 0.025);
    }
  });

  return (
    <group ref={root}>
      <group position={fitted.offset} scale={fitted.scale}>
        <primitive object={santa} />
      </group>
      <WavingArm reducedMotion={reducedMotion} />
      <group ref={sack}>
        <RiceBag />
      </group>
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
  const count = lowPower ? (welcome ? 160 : 130) : (welcome ? 280 : 240);
  const flakes = useMemo(() => {
    const random = seededRandom(151);
    return Array.from({ length: count }, () => ({
      x: (random() - 0.5) * 24,
      y: random() * 13,
      z: (random() - 0.5) * 18 - 2,
      speed: 0.28 + random() * 0.62,
      drift: random() * Math.PI * 2,
      size: 0.018 + random() * 0.034,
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

  useEffect(() => {
    camera.position.set(0, 4.55, 18);
    camera.lookAt(0, 2.25, -1.4);
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.12;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.type = THREE.PCFShadowMap;
    scene.fog = new THREE.Fog("#101d35", 23, 48);
  }, [camera, gl, scene]);

  useFrame((state, delta) => {
    if (ambient.current) {
      ambient.current.intensity = THREE.MathUtils.damp(ambient.current.intensity, welcome ? 1.12 : 0.78, 1.8, delta);
    }
    if (!reducedMotion) {
      const targetX = state.pointer.x * 0.34;
      const targetY = 4.55 + state.pointer.y * 0.16;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 0.7, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 0.7, delta);
      camera.lookAt(0, 2.25, -1.4);
    }
  });

  return (
    <>
      <color attach="background" args={["#111d35"]} />
      <ambientLight ref={ambient} intensity={0.78} color="#c7d7e8" />
      <directionalLight
        position={[-6, 9, 5]}
        intensity={2.5}
        color="#ffedc7"
        castShadow
        shadow-mapSize-width={lowPower ? 512 : 1024}
        shadow-mapSize-height={lowPower ? 512 : 1024}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-6.3, 6.7, -12]} color="#b4d2ff" intensity={1.35} distance={20} />
      <pointLight position={[0, 4.3, 2]} color="#f3c96b" intensity={welcome ? 2 : 0.95} distance={11} />
      <Sky lowPower={lowPower} reducedMotion={reducedMotion} />
      <ChristmasTree lowPower={lowPower} welcome={welcome} reducedMotion={reducedMotion} />
      <Suspense fallback={null}>
        <SantaOrbit lowPower={lowPower} welcome={welcome} reducedMotion={reducedMotion} />
        <WishParticles text={text} lowPower={lowPower} reducedMotion={reducedMotion} />
      </Suspense>
      <Snowfall lowPower={lowPower} welcome={welcome} reducedMotion={reducedMotion} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom intensity={lowPower ? (welcome ? 0.55 : 0.4) : welcome ? 0.9 : 0.68} luminanceThreshold={0.82} luminanceSmoothing={0.24} mipmapBlur />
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
  const [fieldOfView, setFieldOfView] = useState(38);

  useEffect(() => {
    const updateQuality = () => {
      const deviceMemory = navigator.deviceMemory || 4;
      const limitedDevice = navigator.hardwareConcurrency <= 4
        || deviceMemory <= 4
        || window.matchMedia("(max-width: 700px)").matches;
      setPixelRatio(Math.min(window.devicePixelRatio || 1, limitedDevice ? 1.15 : 1.55));
      setFieldOfView(window.innerWidth / window.innerHeight < 0.72 ? 40 : 34);
    };
    updateQuality();
    window.addEventListener("resize", updateQuality);
    return () => window.removeEventListener("resize", updateQuality);
  }, []);

  return (
    <div className="film-canvas" aria-label="Cảnh Giáng Sinh 3D với ông già Noel và cây thông">
      <Canvas
        camera={{ position: [0, 4.55, 18], fov: fieldOfView, near: 0.1, far: 100 }}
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
