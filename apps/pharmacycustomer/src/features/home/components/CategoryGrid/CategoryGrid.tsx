import { Image, Pressable, View } from 'react-native';
import { Gradient, Text } from '@medmate/base-components';
import { radii } from '@medmate/theme';

import type { AppSection, SectionCategory } from '../../types/home';
import { categoryGridStyles as styles } from './CategoryGrid.styles';

export type CategoryGridProps = {
  sections: AppSection[];
  onCategoryPress?: (category: string) => void;
};

export type CategoryTile = {
  id: string;
  category: string;
  url: string;
};

export function categoryTiles(categories: SectionCategory[]): CategoryTile[] {
  return categories
    .slice()
    .sort((left, right) => left.position - right.position)
    .flatMap((category) => {
      const photo = category.images[0];
      if (photo === undefined) return [];
      return [{ id: category.id, category: category.category, url: photo.url }];
    });
}

export function sectionBlocks(
  sections: AppSection[],
): { section: AppSection; categories: CategoryTile[] }[] {
  return sections
    .slice()
    .sort((left, right) => left.position - right.position)
    .flatMap((section) => {
      const categories = categoryTiles(section.categories);
      return categories.length === 0 ? [] : [{ section, categories }];
    });
}

export function CategoryGrid({ sections, onCategoryPress = () => undefined }: CategoryGridProps) {
  const blocks = sectionBlocks(sections);
  if (blocks.length === 0) return null;
  return (
    <View style={styles.list}>
      {blocks.map(({ section, categories }) => (
        <View key={section.id} style={styles.section}>
          <Text variant="sectionTitle">{section.title}</Text>
          <View style={styles.grid}>
            {categories.map((category) => (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                accessibilityLabel={category.category}
                onPress={() => onCategoryPress(category.category)}
                style={styles.cell}
              >
                <Gradient token="art" radius={radii.xxl} style={styles.well}>
                  <Image
                    accessible={false}
                    resizeMode="cover"
                    source={{ uri: category.url }}
                    style={styles.image}
                  />
                </Gradient>
                <Text variant="tileLabel" numberOfLines={2} style={styles.label}>
                  {category.category}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
