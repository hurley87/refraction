import { Linking, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {
  parseMarkdownBlocks,
  resolveGuideAssetUrl,
  type InlineMarkdownToken,
} from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface GuideMarkdownProps {
  markdown: string;
}

async function openMarkdownLink(rawHref: string) {
  const url = resolveGuideAssetUrl(rawHref) ?? rawHref;
  if (!url) return;
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    void Linking.openURL(url).catch(() => {});
  }
}

function renderInlineTokens(
  tokens: readonly InlineMarkdownToken[],
  keyPrefix: string
) {
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (token.type) {
      case 'bold':
        return (
          <Text key={key} style={styles.bold}>
            {token.text}
          </Text>
        );
      case 'italic':
        return (
          <Text key={key} style={styles.italic}>
            {token.text}
          </Text>
        );
      case 'strike':
        return (
          <Text key={key} style={styles.strike}>
            {token.text}
          </Text>
        );
      case 'code':
        return (
          <Text key={key} style={styles.inlineCode}>
            {token.text}
          </Text>
        );
      case 'link':
        return (
          <Text
            key={key}
            accessibilityRole="link"
            onPress={() => void openMarkdownLink(token.href)}
            style={styles.link}
          >
            {token.text}
          </Text>
        );
      case 'text':
      default:
        return <Text key={key}>{token.text}</Text>;
    }
  });
}

/**
 * Lightweight native Markdown renderer for guide & editorial copy, preserving
 * IRL's `#FFF450`-highlighted hyperlink styling from web `GuideArticleMarkdown`.
 */
export function GuideMarkdown({ markdown }: GuideMarkdownProps) {
  const blocks = parseMarkdownBlocks(markdown);
  if (blocks.length === 0) return null;

  return (
    <View style={styles.stack}>
      {blocks.map((block, index) => {
        const key = `md-${index}`;
        switch (block.type) {
          case 'heading': {
            const headingStyle =
              block.level === 1
                ? styles.h1
                : block.level === 2
                  ? styles.h2
                  : block.level === 3
                    ? styles.h3
                    : styles.h4;
            return (
              <Text key={key} style={headingStyle}>
                {renderInlineTokens(block.tokens, key)}
              </Text>
            );
          }
          case 'paragraph':
            return (
              <Text key={key} style={styles.paragraph}>
                {renderInlineTokens(block.tokens, key)}
              </Text>
            );
          case 'blockquote':
            return (
              <View key={key} style={styles.blockquote}>
                <Text style={styles.blockquoteText}>
                  {renderInlineTokens(block.tokens, key)}
                </Text>
              </View>
            );
          case 'list':
            return (
              <View key={key} style={styles.list}>
                {block.items.map((itemTokens, itemIndex) => (
                  <View key={`${key}-li-${itemIndex}`} style={styles.listRow}>
                    <Text style={styles.listBullet}>
                      {block.ordered ? `${itemIndex + 1}.` : '•'}
                    </Text>
                    <Text style={styles.listText}>
                      {renderInlineTokens(itemTokens, `${key}-li-${itemIndex}`)}
                    </Text>
                  </View>
                ))}
              </View>
            );
          case 'hr':
            return <View key={key} style={styles.hr} />;
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  h1: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 24,
    lineHeight: 30,
  },
  h2: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  h3: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 18,
    lineHeight: 24,
  },
  h4: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  paragraph: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 16,
    lineHeight: 23,
  },
  bold: {
    fontFamily: typography.bold,
  },
  italic: {
    fontStyle: 'italic',
  },
  strike: {
    textDecorationLine: 'line-through',
    opacity: 0.8,
  },
  inlineCode: {
    backgroundColor: 'rgba(21, 21, 21, 0.07)',
    fontFamily: typography.regular,
    fontSize: 14,
  },
  link: {
    backgroundColor: colors.accent,
    color: colors.textOnLight,
    fontFamily: typography.bold,
    textDecorationLine: 'underline',
  },
  blockquote: {
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(21, 21, 21, 0.25)',
    paddingLeft: 12,
  },
  blockquoteText: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontStyle: 'italic',
    fontSize: 16,
    lineHeight: 23,
  },
  list: {
    gap: 6,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  listBullet: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 16,
    lineHeight: 23,
  },
  listText: {
    flex: 1,
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 16,
    lineHeight: 23,
  },
  hr: {
    height: 1,
    backgroundColor: colors.dividerLight,
    marginVertical: 4,
  },
});
