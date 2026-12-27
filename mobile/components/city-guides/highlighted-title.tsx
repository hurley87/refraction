import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { buildTitleHighlightSegments } from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface HighlightedTitleProps {
  title: string;
  highlightWords?: readonly string[] | null;
  uppercase?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

/**
 * Editorial/guide title renderer with `#FFF450` yellow highlight spans on matched
 * phrases (Figma nodes `24:237`, `24:378`, `24:439`).
 */
export function HighlightedTitle({
  title,
  highlightWords,
  uppercase = false,
  style,
  numberOfLines,
}: HighlightedTitleProps) {
  const display = uppercase ? title.toUpperCase() : title;
  const phrases = uppercase
    ? (highlightWords ?? []).map((w) => w.toUpperCase())
    : highlightWords;

  const segments = buildTitleHighlightSegments(display, phrases);

  if (segments.length === 0) return null;

  return (
    <Text numberOfLines={numberOfLines} style={[styles.base, style]}>
      {segments.map((segment, index) =>
        segment.highlight ? (
          <Text key={`h-${index}`} style={styles.highlight}>
            {` ${segment.text} `}
          </Text>
        ) : (
          <Text key={`p-${index}`}>{segment.text}</Text>
        )
      )}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 36,
    lineHeight: 42,
  },
  highlight: {
    backgroundColor: colors.accent,
    color: colors.textOnLight,
  },
});
