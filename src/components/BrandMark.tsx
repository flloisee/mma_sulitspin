import Svg, { Circle, Line, Path } from 'react-native-svg';

const NOTCHES = Array.from({ length: 12 }, (_, index) => {
  const rad = (index * 30 * Math.PI) / 180;
  return {
    x1: 16 + Math.cos(rad) * 8.5,
    y1: 16 + Math.sin(rad) * 8.5,
    x2: 16 + Math.cos(rad) * 12.2,
    y2: 16 + Math.sin(rad) * 12.2,
    major: index % 3 === 0,
  };
});

export function BrandMark({
  size = 24,
  color,
  accent,
}: {
  size?: number;
  color: string;
  accent?: string;
}) {
  const highlight = accent ?? color;
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Circle cx={16} cy={16} r={13.5} stroke={color} strokeWidth={1.75} />
      {NOTCHES.map((notch, index) => (
        <Line
          key={index}
          x1={notch.x1}
          y1={notch.y1}
          x2={notch.x2}
          y2={notch.y2}
          stroke={notch.major ? highlight : color}
          strokeWidth={notch.major ? 1.8 : 1.2}
          strokeLinecap="round"
          opacity={notch.major ? 1 : 0.5}
        />
      ))}
      <Path d="M 16 2.5 L 18.2 6.2 L 13.8 6.2 Z" fill={highlight} />
      <Circle cx={16} cy={16} r={4.2} fill={highlight} />
    </Svg>
  );
}
