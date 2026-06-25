import Svg, { Circle, G, Line } from "react-native-svg";

type BrandMarkProps = {
	size?: number;
};

const RAY_COLOR = "#3F5A42";
const CENTER_COLOR = "#3F5A42";
const INNER_COLOR = "#E6CCA8";

const RAY_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export const BrandMark = ({ size = 28 }: BrandMarkProps) => (
	<Svg width={size} height={size} viewBox="0 0 128 128" fill="none">
		<G x={64} y={64} stroke={RAY_COLOR}>
			{RAY_ANGLES.map((angle) => (
				<Line
					key={angle}
					x1={0}
					y1={-50}
					x2={0}
					y2={-32}
					strokeWidth={3.5}
					strokeLinecap="round"
					rotation={angle}
				/>
			))}
			<Circle r={20} fill={CENTER_COLOR} stroke="none" />
			<Circle r={14} fill={INNER_COLOR} stroke="none" />
		</G>
	</Svg>
);
