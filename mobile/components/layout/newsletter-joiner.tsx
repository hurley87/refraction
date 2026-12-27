import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ArrowRightIcon, WelcomeEllipse } from '@/components/icons/irl-icons';
import { subscribeToNewsletter } from '@/lib/api';
import { colors, typography } from '@/lib/theme';

type SubmissionState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'success'; message: string }
  | { status: 'already-subscribed'; message: string }
  | { status: 'error'; message: string };

/**
 * Editorial newsletter signup block matching Figma node 21:183 (`Footer` newsletter)
 * and wired to the existing backend `POST /api/newsletter` endpoint.
 */
export function NewsletterJoiner() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<SubmissionState>({ status: 'idle' });

  const isSubmitting = state.status === 'submitting';
  const canSubmit = !isSubmitting && email.trim().length > 0;

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setState({ status: 'submitting' });
    try {
      const result = await subscribeToNewsletter(email);
      setState(result);
      setEmail('');
    } catch (err) {
      setState({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Failed to subscribe. Please try again.',
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <WelcomeEllipse size={20} />
        <Text style={styles.heading}>Stay up to date with our newsletter</Text>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel="Newsletter email address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          editable={!isSubmitting}
          keyboardType="email-address"
          onChangeText={(value) => {
            setEmail(value);
            if (state.status !== 'idle') {
              setState({ status: 'idle' });
            }
          }}
          onSubmitEditing={() => void handleSubmit()}
          placeholder="john@gmail.com"
          placeholderTextColor={colors.inputPlaceholder}
          returnKeyType="send"
          style={styles.input}
          textContentType="emailAddress"
          value={email}
        />

        <Pressable
          accessibilityLabel="Subscribe to newsletter"
          accessibilityRole="button"
          disabled={!canSubmit}
          onPress={() => void handleSubmit()}
          style={({ pressed }) => [
            styles.submitButton,
            (!canSubmit || pressed) && styles.submitButtonMuted,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.text} size="small" />
          ) : (
            <ArrowRightIcon color={colors.text} size={20} />
          )}
        </Pressable>
      </View>

      {state.status === 'success' ? (
        <Text accessibilityRole="alert" style={styles.successText}>
          {state.message}
        </Text>
      ) : null}

      {state.status === 'already-subscribed' ? (
        <Text accessibilityRole="alert" style={styles.infoText}>
          {state.message}
        </Text>
      ) : null}

      {state.status === 'error' ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {state.message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heading: {
    color: colors.text,
    fontFamily: typography.bold,
    fontSize: 19,
    lineHeight: 24,
    flexShrink: 1,
    textAlign: 'center',
  },
  inputRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 40,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 2,
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: typography.regular,
    fontSize: 15,
  },
  submitButton: {
    width: 40,
    height: 40,
    borderRadius: 2,
    backgroundColor: colors.submitButton,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonMuted: {
    opacity: 0.65,
  },
  successText: {
    color: colors.success,
    fontFamily: typography.regular,
    fontSize: 14,
    textAlign: 'center',
  },
  infoText: {
    color: colors.info,
    fontFamily: typography.regular,
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: {
    color: colors.danger,
    fontFamily: typography.regular,
    fontSize: 14,
    textAlign: 'center',
  },
});
