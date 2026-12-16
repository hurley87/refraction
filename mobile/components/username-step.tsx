import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, typography } from '@/lib/theme';
import { mobileUsernameSchema, sanitizeUsernameDraft } from '@/lib/username';

interface UsernameStepProps {
  isSubmitting?: boolean;
  serverError?: string | null;
  onContinue: (normalizedUsername: string) => Promise<void> | void;
}

export function UsernameStep({
  isSubmitting = false,
  serverError,
  onContinue,
}: UsernameStepProps) {
  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleChange = (value: string) => {
    setDraft(sanitizeUsernameDraft(value));
    if (validationError) setValidationError(null);
  };

  const handleSubmit = async () => {
    const parsed = mobileUsernameSchema.safeParse(draft);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? 'Enter a valid username'
      );
      return;
    }

    setValidationError(null);
    await onContinue(parsed.data);
  };

  const displayedError = validationError ?? serverError;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.wrapper}
    >
      <View style={styles.card}>
        <Text style={styles.eyebrow}>STEP 1 OF 2</Text>
        <Text style={styles.title}>Choose your IRL username</Text>
        <Text style={styles.subtitle}>
          This links your IRL Card to your member profile so purchases and
          points stay synced across mobile and web.
        </Text>

        <View style={styles.inputRow}>
          <Text style={styles.atPrefix}>@</Text>
          <TextInput
            accessibilityLabel="IRL username"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isSubmitting}
            maxLength={30}
            onChangeText={handleChange}
            onSubmitEditing={() => void handleSubmit()}
            placeholder="yourname"
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
            style={styles.input}
            value={draft}
          />
        </View>

        <Text style={styles.hint}>
          3–30 characters · lowercase letters, numbers, dots, underscores, or
          hyphens
        </Text>

        {displayedError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {displayedError}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting || draft.length < 3}
          onPress={() => void handleSubmit()}
          style={({ pressed }) => [
            styles.button,
            (pressed || isSubmitting || draft.length < 3) &&
              styles.buttonDisabled,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.accentText} />
          ) : (
            <Text style={styles.buttonText}>Continue to IRL Card</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
    gap: 14,
  },
  eyebrow: {
    color: colors.accent,
    fontFamily: typography.semiBold,
    fontSize: 12,
    letterSpacing: 1.1,
  },
  title: {
    color: colors.text,
    fontFamily: typography.semiBold,
    fontSize: 24,
    lineHeight: 30,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  atPrefix: {
    color: colors.textMuted,
    fontFamily: typography.medium,
    fontSize: 16,
    marginRight: 4,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: typography.medium,
    fontSize: 16,
    paddingVertical: 14,
  },
  hint: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 12,
  },
  error: {
    color: colors.danger,
    fontFamily: typography.medium,
    fontSize: 13,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: colors.accentText,
    fontFamily: typography.semiBold,
    fontSize: 15,
  },
});
