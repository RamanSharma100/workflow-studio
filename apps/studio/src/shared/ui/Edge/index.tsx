type EdgeProps = {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
};

const Edge = ({ sourceX, sourceY, targetX, targetY }: EdgeProps) => {
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;

  return (
    <svg
      style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
      width="100%"
      height="100%">
      <line
        x1={sourceX}
        y1={sourceY}
        x2={targetX}
        y2={targetY}
        stroke="#6b7280"
        strokeWidth="2"
      />
      <circle cx={midX} cy={midY} r="4" fill="#3b82f6" />
    </svg>
  );
};

export default Edge;
