import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Pulse, useTheme } from '@medmate/base-components';
import { gutter, radii, spacing } from '@medmate/theme';

import { tileWidth } from '../../components/CategoryGrid/CategoryGrid.styles';
import { homeLoading } from '../../utils/copy';

const tiles = Array.from({ length: 8 }, (_, index) => index);

/** The shape of the first Home section, shown while it loads. */
export function HomeSkeleton() {
  const { semantic } = useTheme();
  const width = tileWidth(useWindowDimensions().width);
  const fill = { backgroundColor: semantic.surfaceSunken };
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={homeLoading}>
      <Pulse>
        <View style={styles.root}>
          {' '}
          <View style={[styles.title, fill]} />
          <View style={styles.grid}>
            {tiles.map((tile) => (
              <View key={tile} style={{ width }}>
                <View style={[styles.tile, fill]} />
                <View style={[styles.label, fill]} />
              </View>
            ))}
          </View>
        </View>
      </Pulse>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md, paddingHorizontal: gutter },
  title: { width: '55%', height: spacing.xxl, borderRadius: radii.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  tile: { width: '100%', aspectRatio: 1, borderRadius: radii.xl },
  label: {
    alignSelf: 'center',
    width: '70%',
    height: spacing.md,
    marginTop: spacing.sm,
    borderRadius: radii.xs,
  },
});
