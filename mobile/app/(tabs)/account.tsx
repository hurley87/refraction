import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  getAllUserEmbeddedEthereumWallets,
  usePrivy,
} from '@privy-io/expo';
import { usePlayerSync } from '@/hooks/use-player-sync';
import { CARD_ENVIRONMENT } from '@/lib/config';
import { clearCachedPlayer } from '@/lib/storage';
import { colors, typography } from '@/lib/theme';

function extractEmail(user: ReturnType<typeof usePrivy>['user']): string {
  if (!user) return 'Not set';
  for (const account of user.linked_accounts ?? []) {
    if (account.type === 'email' && 'address' in account && account.address) {
      return String(account.address);
    }
  }
  return 'Not set';
}

export default function AccountScreen() {
  const { user, logout } = usePrivy();
  const wallet = user ? getAllUserEmbeddedEthereumWallets(user)[0] : undefined;
  const { effectiveUsername, syncedCardId, isSynced } = usePlayerSync(
    wallet?.address
  );
  const [copied, setCopied] = useState(false);

  const email = extractEmail(user);

  const handleCopyWallet = async () => {
    if (!wallet?.address) return;
    await Clipboard.setStringAsync(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleLogout = async () => {
    await clearCachedPlayer();
    await logout();
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>IRL Member Profile</Text>

        <View style={styles.row}>
          <Text style={styles.label}>Username</Text>
          <Text style={styles.value}>
            {effectiveUsername ? `@${effectiveUsername}` : 'Not set yet'}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{email}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Supabase Sync</Text>
          <Text
            style={[
              styles.value,
              { color: isSynced ? colors.success : colors.textMuted },
            ]}
          >
            {isSynced ? 'Synced to players' : 'Pending onboarding'}
          </Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>IRL Card ({CARD_ENVIRONMENT})</Text>
          <Text
            numberOfLines={1}
            ellipsizeMode="middle"
            style={[styles.value, styles.cardIdValue]}
          >
            {syncedCardId ?? 'Not issued yet'}
          </Text>
        </View>

        <View style={styles.walletBlock}>
          <Text style={styles.label}>Embedded Privy Wallet (EVM)</Text>
          <Text numberOfLines={1} ellipsizeMode="middle" style={styles.wallet}>
            {wallet?.address ?? 'Provisioning...'}
          </Text>
          {wallet?.address ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleCopyWallet()}
              style={styles.copyButton}
            >
              <Text style={styles.copyButtonText}>
                {copied ? 'Copied!' : 'Copy address'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => void handleLogout()}
        style={({ pressed }) => [
          styles.logoutButton,
          pressed && styles.logoutPressed,
        ]}
      >
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 20,
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 18,
    gap: 16,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: typography.semiBold,
    fontSize: 18,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  label: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 14,
  },
  value: {
    color: colors.text,
    fontFamily: typography.medium,
    fontSize: 14,
  },
  cardIdValue: {
    maxWidth: 180,
  },
  walletBlock: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    gap: 8,
  },
  wallet: {
    color: colors.text,
    fontFamily: typography.medium,
    fontSize: 13,
  },
  copyButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderColor: colors.border,
    borderWidth: 1,
  },
  copyButtonText: {
    color: colors.accent,
    fontFamily: typography.medium,
    fontSize: 12,
  },
  logoutButton: {
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutPressed: {
    opacity: 0.75,
  },
  logoutText: {
    color: colors.danger,
    fontFamily: typography.semiBold,
    fontSize: 15,
  },
});
