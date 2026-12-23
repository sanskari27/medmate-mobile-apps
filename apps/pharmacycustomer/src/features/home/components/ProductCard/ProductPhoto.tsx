import { Gradient, Icon, Text, themedStyles, useTheme } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { offLabel } from '../../utils/copy';

/** A product photo on the mint tile, with its discount in the corner. */
export function ProductPhoto({
  image,
  off = null,
  radius = 0,
  style,
}: {
  image: string | null;
  off?: number | null;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useProductPhotoStyles();
  const { brand, semantic } = useTheme();
  return (
    <Gradient token="art" radius={radius} style={[styles.tile, style]}>
      {image === null ? (
        <Icon name="pill" size={28} color={semantic.textAccent} />
      ) : (
        <Image
          accessible={false}
          resizeMode="contain"
          source={{ uri: image }}
          style={styles.image}
        />
      )}
      {off === null ? null : (
        <View style={styles.off}>
          <Text variant="tag" color={brand.forest}>
            {offLabel(off)}
          </Text>
        </View>
      )}
    </Gradient>
  );
}

const useProductPhotoStyles = themedStyles(({ brand }) =>
  StyleSheet.create({
    tile: { alignItems: 'center', justifyContent: 'center', padding: spacing.xs },
    /** Multiply lets the mint show through a photo shot on white. */
    image: { width: '100%', height: '100%', mixBlendMode: 'multiply' },
    off: {
      position: 'absolute',
      top: 0,
      left: 0,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
      borderBottomRightRadius: radii.md,
      backgroundColor: brand.gold,
    },
  }),
);
