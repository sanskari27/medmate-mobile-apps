import Svg, { Path } from 'react-native-svg';

export function PowerMark({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M9 1.5V9"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.8 4.95C14.7363 5.89703 15.3716 7.09987 15.6258 8.40714C15.8801 9.7144 15.742 11.0677 15.2288 12.2966C14.7157 13.5255 13.8505 14.5752 12.7421 15.3135C11.6338 16.0518 10.3318 16.4458 9 16.4458C7.66824 16.4458 6.36624 16.0518 5.25787 15.3135C4.14951 14.5752 3.28431 13.5255 2.77117 12.2966C2.25804 11.0677 2.1199 9.7144 2.37415 8.40714C2.6284 7.09987 3.26367 5.89703 4.2 4.95"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
