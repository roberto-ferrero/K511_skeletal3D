import { Html } from "@react-three/drei";

import type { RigidbodyMetadata } from "@/types/pageGraph";

type Props = {
  metadata: RigidbodyMetadata;
};

const badgeStyle: React.CSSProperties = {
  background: "rgba(0, 120, 255, 0.9)",
  color: "white",
  padding: "2px 6px",
  borderRadius: "4px",
  fontSize: "10px",
  fontWeight: "bold",
  fontFamily: "monospace",
  whiteSpace: "nowrap",
  pointerEvents: "none",
  userSelect: "none",
};

function getRigidbodyLabel(type: RigidbodyMetadata["rigidbodyType"]): string {
  switch (type) {
    case "dynamic":
      return "RB";
    case "fixed":
      return "RB·F";
    case "kinematic_position_based":
      return "RB·KP";
    case "kinematic_velocity_based":
      return "RB·KV";
    default:
      return "RB";
  }
}

export const RigidbodyBadge = ({ metadata }: Props) => {
  const label = getRigidbodyLabel(metadata.rigidbodyType);

  return (
    <Html position={[0, 0.8, 0]} center style={{ pointerEvents: "none" }}>
      <div style={badgeStyle}>{label}</div>
    </Html>
  );
};
