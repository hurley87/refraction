import { Image, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { GuideMarkdown } from '@/components/city-guides/guide-markdown';
import {
  resolveGuideAssetUrl,
  type EditorialBlockDto,
  type EditorialTypographyStyle,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface EditorialBlocksProps {
  blocks: readonly EditorialBlockDto[];
}

const TYPOGRAPHY_STYLES: Record<EditorialTypographyStyle, TextStyle> = {
  h1: {
    fontFamily: typography.expanded,
    fontSize: 32,
    lineHeight: 36,
  },
  h2: {
    fontFamily: typography.bold,
    fontSize: 28,
    lineHeight: 33,
  },
  h3: {
    fontFamily: typography.bold,
    fontSize: 24,
    lineHeight: 29,
  },
  h4: {
    fontFamily: typography.bold,
    fontSize: 20,
    lineHeight: 25,
  },
  title1: {
    fontFamily: typography.bold,
    fontSize: 30,
    lineHeight: 35,
  },
  title2: {
    fontFamily: typography.bold,
    fontSize: 26,
    lineHeight: 31,
  },
  title3: {
    fontFamily: typography.bold,
    fontSize: 22,
    lineHeight: 28,
  },
  title4: {
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  title5: {
    fontFamily: typography.bold,
    fontSize: 16,
    lineHeight: 21,
  },
  display0: {
    fontFamily: typography.expanded,
    fontSize: 36,
    lineHeight: 40,
  },
  display1: {
    fontFamily: typography.expanded,
    fontSize: 30,
    lineHeight: 34,
  },
  display2: {
    fontFamily: typography.expanded,
    fontSize: 25,
    lineHeight: 30,
  },
  labelSmall: {
    fontFamily: typography.bold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  labelMedium: {
    fontFamily: typography.bold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  labelLarge: {
    fontFamily: typography.bold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  bodySmall: {
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  bodyMedium: {
    fontFamily: typography.regular,
    fontSize: 16,
    lineHeight: 23,
  },
  bodyLarge: {
    fontFamily: typography.regular,
    fontSize: 18,
    lineHeight: 26,
  },
};

/**
 * Renders structured editorial blocks (`paragraph`, `typography`, `image`)
 * mirroring web `EditorialArticleBlocks` and Figma node `24:443`.
 */
export function EditorialBlocks({ blocks }: EditorialBlocksProps) {
  if (blocks.length === 0) return null;

  return (
    <View style={styles.container}>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;
        switch (block.type) {
          case 'paragraph':
            if (!block.text.trim()) return null;
            return <GuideMarkdown key={key} markdown={block.text} />;
          case 'typography':
            if (!block.text.trim()) return null;
            return (
              <Text
                key={key}
                style={[styles.typographyBase, TYPOGRAPHY_STYLES[block.style]]}
              >
                {block.text}
              </Text>
            );
          case 'image': {
            const imageUri = resolveGuideAssetUrl(block.src);
            if (!imageUri) return null;
            return (
              <View key={key} style={styles.imageBlock}>
                <View style={styles.imageWrap}>
                  <Image
                    accessibilityIgnoresInvertColors
                    accessibilityLabel={block.alt || block.caption || 'Editorial photo'}
                    resizeMode="cover"
                    source={{ uri: imageUri }}
                    style={StyleSheet.absoluteFillObject}
                  />
                </View>
                {block.caption ? (
                  <Text style={styles.caption}>{block.caption}</Text>
                ) : null}
              </View>
            );
          }
          default:
            return null;
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  typographyBase: {
    color: colors.textOnLight,
  },
  imageBlock: {
    gap: 8,
  },
  imageWrap: {
    width: '100%',
    height: 360,
    backgroundColor: colors.surfaceLightMuted,
    overflow: 'hidden',
  },
  caption: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 13,
    lineHeight: 18,
  },
});
