import React from 'react';
import type {AccessoryId, AccessoryLoadout} from './types';

function SingleAccessoryMesh({id}: {id: AccessoryId}) {
  if (id === 'none') return null;

  switch (id) {
    case 'shades':
      return (
        <mesh position={[0, 1.84, -0.21]}>
          <boxGeometry args={[0.3, 0.09, 0.06]} />
          <meshStandardMaterial color="#09090b" metalness={0.9} roughness={0.1} />
        </mesh>
      );
    case 'rose_mouth':
      return (
        <group position={[0.05, 1.67, -0.24]} rotation={[0, 0, -0.25]}>
          <mesh>
            <cylinderGeometry args={[0.015, 0.015, 0.28, 6]} />
            <meshStandardMaterial color="#16a34a" />
          </mesh>
          <mesh position={[0.08, -0.02, -0.05]}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshStandardMaterial
              color="#e11d48"
              emissive="#f43f5e"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      );
    case 'crown':
      return (
        <mesh position={[0, 2.08, 0]}>
          <cylinderGeometry args={[0.22, 0.16, 0.16, 6]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#eab308"
            emissiveIntensity={0.8}
            metalness={0.9}
          />
        </mesh>
      );
    case 'halo':
      return (
        <mesh position={[0, 2.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.24, 0.035, 8, 24]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#facc15"
            emissiveIntensity={0.62}
          />
        </mesh>
      );
    case 'angel_wings':
      return (
        <group position={[0, 1.32, 0.25]}>
          <mesh position={[-0.36, 0.14, 0.08]} rotation={[0.15, -0.45, 0.28]}>
            <boxGeometry args={[0.56, 0.72, 0.06]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#bae6fd"
              emissiveIntensity={0.65}
            />
          </mesh>
          <mesh position={[0.36, 0.14, 0.08]} rotation={[0.15, 0.45, -0.28]}>
            <boxGeometry args={[0.56, 0.72, 0.06]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive="#bae6fd"
              emissiveIntensity={0.65}
            />
          </mesh>
        </group>
      );
    case 'detective_glass':
      return (
        <group position={[0.42, 1.4, -0.35]} rotation={[0.2, 0, -0.35]}>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
            <meshStandardMaterial color="#78350f" />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <torusGeometry args={[0.16, 0.03, 8, 20]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.02, 14]} />
            <meshStandardMaterial color="#7dd3fc" transparent opacity={0.55} />
          </mesh>
        </group>
      );
    case 'star_shades':
      return (
        <group position={[0, 1.84, -0.22]}>
          <mesh position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.12, 0.12, 0.04]} />
            <meshStandardMaterial
              color="#f472b6"
              emissive="#ec4899"
              emissiveIntensity={0.42}
            />
          </mesh>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.12, 0.12, 0.04]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#eab308"
              emissiveIntensity={0.42}
            />
          </mesh>
        </group>
      );
    case 'press_hat':
      return (
        <group position={[0, 2.02, 0]}>
          <mesh>
            <cylinderGeometry args={[0.24, 0.26, 0.18, 12]} />
            <meshStandardMaterial color="#44403c" roughness={0.65} />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.03, 16]} />
            <meshStandardMaterial color="#292524" />
          </mesh>
          <mesh position={[0.1, 0.05, -0.22]} rotation={[0, 0, -0.2]}>
            <boxGeometry args={[0.18, 0.11, 0.03]} />
            <meshStandardMaterial
              color="#fef9c3"
              emissive="#fef08a"
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>
      );
    case 'devil_wings':
      return (
        <group position={[0, 1.32, 0.24]}>
          <mesh position={[-0.36, 0.12, 0.08]} rotation={[0.2, -0.5, 0.35]}>
            <boxGeometry args={[0.54, 0.62, 0.06]} />
            <meshStandardMaterial
              color="#9f1239"
              emissive="#e11d48"
              emissiveIntensity={0.65}
            />
          </mesh>
          <mesh position={[0.36, 0.12, 0.08]} rotation={[0.2, 0.5, -0.35]}>
            <boxGeometry args={[0.54, 0.62, 0.06]} />
            <meshStandardMaterial
              color="#9f1239"
              emissive="#e11d48"
              emissiveIntensity={0.65}
            />
          </mesh>
        </group>
      );
    case 'bowtie':
      return (
        <group position={[0, 1.44, -0.22]}>
          <mesh position={[-0.1, 0, 0]} rotation={[0, 0, 0.25]}>
            <boxGeometry args={[0.15, 0.09, 0.05]} />
            <meshStandardMaterial
              color="#e11d48"
              emissive="#be123c"
              emissiveIntensity={0.4}
            />
          </mesh>
          <mesh position={[0.1, 0, 0]} rotation={[0, 0, -0.25]}>
            <boxGeometry args={[0.15, 0.09, 0.05]} />
            <meshStandardMaterial
              color="#e11d48"
              emissive="#be123c"
              emissiveIntensity={0.4}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.8} />
          </mesh>
        </group>
      );
    case 'shoulder_cat':
      return (
        <group position={[-0.38, 1.62, 0.04]}>
          <mesh>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial color="#fb923c" />
          </mesh>
          <mesh position={[0, 0.14, -0.04]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#fdba74" />
          </mesh>
        </group>
      );
    case 'shoulder_pigeon':
      return (
        <group position={[0.38, 1.62, 0.04]}>
          <mesh>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <mesh position={[0, 0.13, -0.05]}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[0, 0.12, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.03, 0.08, 6]} />
            <meshStandardMaterial color="#facc15" />
          </mesh>
        </group>
      );
    case 'monocle':
      return (
        <group position={[0.11, 1.84, -0.22]}>
          <mesh>
            <torusGeometry args={[0.085, 0.018, 8, 18]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#eab308"
              emissiveIntensity={0.85}
              metalness={0.9}
            />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 0.01, 12]} />
            <meshStandardMaterial color="#7dd3fc" transparent opacity={0.55} />
          </mesh>
        </group>
      );
    case 'heart_earrings':
      return (
        <group position={[0, 1.72, -0.02]}>
          <mesh position={[-0.25, 0, 0]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#f472b6"
              emissive="#ec4899"
              emissiveIntensity={1.2}
            />
          </mesh>
          <mesh position={[0.25, 0, 0]}>
            <octahedronGeometry args={[0.075, 0]} />
            <meshStandardMaterial
              color="#f472b6"
              emissive="#ec4899"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      );
    case 'flower_crown':
      return (
        <group position={[0, 2.04, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24]}>
                <sphereGeometry args={[0.075, 8, 8]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#f472b6' : '#fef08a'}
                  emissive={i % 2 === 0 ? '#ec4899' : '#eab308'}
                  emissiveIntensity={0.6}
                />
              </mesh>
            );
          })}
        </group>
      );
    case 'cyber_visor':
      return (
        <mesh position={[0, 1.84, -0.22]}>
          <boxGeometry args={[0.34, 0.095, 0.05]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#06b6d4"
            emissiveIntensity={0.48}
            transparent
            opacity={0.78}
          />
        </mesh>
      );
    case 'golden_cape':
      return (
        <mesh position={[0, 1.05, 0.25]} rotation={[0.16, 0, 0]}>
          <boxGeometry args={[0.72, 1.15, 0.06]} />
          <meshStandardMaterial
            color="#eab308"
            emissive="#ca8a04"
            emissiveIntensity={0.45}
            metalness={0.75}
            roughness={0.25}
          />
        </mesh>
      );
    case 'panda_hood':
      return (
        <group position={[0, 2.08, 0]}>
          <mesh position={[-0.18, 0.08, 0]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color="#18181b" />
          </mesh>
          <mesh position={[0.18, 0.08, 0]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color="#18181b" />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.24, 0.25, 0.12, 12]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>
      );
    case 'mini_ufo':
      return (
        <group position={[0.48, 2.38, -0.1]}>
          <mesh>
            <cylinderGeometry args={[0.12, 0.24, 0.08, 14]} />
            <meshStandardMaterial
              color="#94a3b8"
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0ea5e9"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}

/** Renders up to 4 simultaneous accessory slots (Head, Face, Back, Buddy) cleanly! */
export const PlayerAccessories3D = React.memo(function PlayerAccessories3D({
  loadout,
  fallbackSingle,
}: {
  loadout?: AccessoryLoadout;
  fallbackSingle?: AccessoryId;
}) {
  const uniqueIds = new Set<AccessoryId>();
  if (loadout) {
    if (loadout.head !== 'none') uniqueIds.add(loadout.head);
    if (loadout.face !== 'none') uniqueIds.add(loadout.face);
    if (loadout.back !== 'none') uniqueIds.add(loadout.back);
    if (loadout.buddy !== 'none') uniqueIds.add(loadout.buddy);
  }
  if (uniqueIds.size === 0 && fallbackSingle && fallbackSingle !== 'none') {
    uniqueIds.add(fallbackSingle);
  }
  if (uniqueIds.size === 0) return null;
  return (
    <group>
      {Array.from(uniqueIds).map((id) => (
        <SingleAccessoryMesh key={id} id={id} />
      ))}
    </group>
  );
});
