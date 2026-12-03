import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { brand, mint, neutral } from '@medmate/theme';

const skyline =
  'M0 148 V118 h18 v-22 h16 v22 h12 v-36 h22 v36 h20 v-16 h28 v16 h14 v-28 h18 v28 h24 v-40 h16 v40 h20 v-14 h30 v14 h18 v-24 h20 v24 H360 V148 Z';

/** Rider and skyline drawn for the join hero. Decorative only. */
export function RiderArt() {
  return (
    <Svg width="100%" height={160} viewBox="0 0 360 160" accessible={false}>
      <Path d={skyline} fill={mint[300]} fillOpacity={0.45} />
      <Path d="M0 148 H360" stroke={mint[200]} strokeWidth={2} />
      <Rect x="118" y="78" width="46" height="40" rx="8" fill={brand.green} />
      <Path d="M141 90 v16 M133 98 h16" stroke={brand.gold} strokeWidth={3} strokeLinecap="round" />
      <Path d="M150 108 h92 c10 0 16 8 16 14 H168 c-6-10-12-14-18-14z" fill={brand.green} />
      <Rect x="176" y="96" width="36" height="10" rx="5" fill={brand.green700} />
      <Circle cx="150" cy="132" r="18" fill={brand.gold} />
      <Circle cx="150" cy="132" r="7" fill={neutral.ink} />
      <Circle cx="248" cy="132" r="18" fill={brand.gold} />
      <Circle cx="248" cy="132" r="7" fill={neutral.ink} />
      <Path d="M230 108 L248 114" stroke={neutral.ink} strokeWidth={3} strokeLinecap="round" />
      <Circle cx="214" cy="62" r="11" fill={neutral.ink} />
      <Path
        d="M214 74 C206 88 198 96 188 102"
        stroke={neutral.ink}
        strokeWidth={7}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M200 90 L236 104" stroke={neutral.ink} strokeWidth={6} strokeLinecap="round" />
      <Path d="M196 100 L176 118" stroke={neutral.ink} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
