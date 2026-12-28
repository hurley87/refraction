import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  getAllUserEmbeddedEthereumWallets,
  usePrivy,
} from '@privy-io/expo';
import {
  CardSummaryView,
  useGetCardsForUser,
  useSignUpForCard,
} from '@privy-io/expo/cards';
import { IrlCardEditorialHero } from '@/components/home/irl-card-hero-section';
import { UsernameStep } from '@/components/username-step';
import { usePlayerSync } from '@/hooks/use-player-sync';
import {
  CARD_ASSET,
  CARD_CHAIN_ID,
  CARD_ENVIRONMENT,
  PRODUCTION_SPEND_APPROVAL,
} from '@/lib/config';
import { colors, typography } from '@/lib/theme';

export default function IrlCardScreen() {
  const { isReady, user } = usePrivy();
  const { getCardsForUser } = useGetCardsForUser();
  const { signUp, isOpen } = useSignUpForCard();

  const embeddedWallet = user
    ? getAllUserEmbeddedEthereumWallets(user)[0]
    : undefined;
  const walletId = embeddedWallet?.id;
  const walletAddress = embeddedWallet?.address;

  const {
    effectiveUsername,
    serverCardId,
    isSynced,
    isLoadingPlayer,
    isSyncing,
    syncError,
    syncPlayer,
  } = usePlayerSync(walletAddress);

  const [cardId, setCardId] = useState<string | null>(null);
  const [chosenUsername, setChosenUsername] = useState<string | null>(null);
  const [needsApprovalRetry, setNeedsApprovalRetry] = useState(false);
  const [isLoadingCards, setIsLoadingCards] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const resolvedUsername = chosenUsername ?? effectiveUsername ?? null;

  /**
   * Paginate getCardsForUser until next_cursor is null and select the first
   * active or inactive (frozen) card matching this wallet, chain, and asset.
   */
  const findExistingCard = useCallback(async (): Promise<string | null> => {
    if (!walletId) return null;
    let cursor: string | undefined;

    do {
      const page = await getCardsForUser({
        environment: CARD_ENVIRONMENT,
        limit: 20,
        cursor,
      });

      const existing = page.data.find(
        (card) =>
          card.wallet_id === walletId &&
          card.chain_id === CARD_CHAIN_ID &&
          card.asset === CARD_ASSET &&
          (card.status === 'active' || card.status === 'inactive')
      );

      if (existing) {
        return existing.id;
      }

      cursor = page.next_cursor ?? undefined;
    } while (cursor);

    return null;
  }, [getCardsForUser, walletId]);

  const loadCards = useCallback(async () => {
    if (!isReady || !walletId) return;
    setIsLoadingCards(true);
    setListError(null);
    try {
      const existingId = await findExistingCard();
      setCardId(existingId);
    } catch (err) {
      setListError(
        err instanceof Error
          ? err.message
          : 'Could not load your IRL Card status. Please retry.'
      );
    } finally {
      setIsLoadingCards(false);
    }
  }, [findExistingCard, isReady, walletId]);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  // Idempotently ensure returning cardholders have both their players row and
  // irl_card_id persisted in Supabase (checks serverCardId, not stale local cache).
  useEffect(() => {
    if (!cardId || isLoadingPlayer || isSyncing || !walletAddress) return;
    if (isSynced && serverCardId === cardId) return;
    void syncPlayer({
      username: resolvedUsername ?? undefined,
      cardId,
    }).catch(() => {
      // Error surfaced via syncError banner with retry button.
    });
  }, [
    cardId,
    isLoadingPlayer,
    isSynced,
    serverCardId,
    isSyncing,
    walletAddress,
    resolvedUsername,
    syncPlayer,
  ]);

  const handleUsernameContinue = async (normalizedUsername: string) => {
    setActionError(null);
    // Sync username immediately so conflicts (409) are caught before KYC.
    await syncPlayer({ username: normalizedUsername });
    setChosenUsername(normalizedUsername);
  };

  const handleCardSignUp = async () => {
    if (!isReady || !walletId || isApplying || isOpen) return;
    setIsApplying(true);
    setActionError(null);

    try {
      const { id } = await signUp(
        CARD_ENVIRONMENT === 'production' && PRODUCTION_SPEND_APPROVAL
          ? {
              environment: 'production',
              walletId,
              chainId: CARD_CHAIN_ID,
              asset: CARD_ASSET,
              spendApproval: PRODUCTION_SPEND_APPROVAL,
            }
          : {
              environment: 'sandbox',
              walletId,
              chainId: CARD_CHAIN_ID,
              asset: CARD_ASSET,
            }
      );

      setCardId(id);
      setNeedsApprovalRetry(false);

      // Sync onboarded user to Supabase `players` once card onboarding completes.
      await syncPlayer({
        username: resolvedUsername ?? undefined,
        cardId: id,
      });
    } catch (err) {
      if (cardId) {
        setNeedsApprovalRetry(true);
      }
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not complete IRL Card setup. Please try again.'
      );
    } finally {
      setIsApplying(false);
    }
  };

  if (!isReady || !walletId || isLoadingCards || isLoadingPlayer) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} size="large" />
        <Text style={styles.loadingText}>
          {!walletId
            ? 'Setting up your Privy wallet...'
            : 'Loading your IRL Card...'}
        </Text>
      </View>
    );
  }

  // Per Privy docs: never treat a failed list call as "no card" and start signup.
  if (listError) {
    return (
      <View style={styles.centered}>
        <Text accessibilityRole="alert" style={styles.errorText}>
          {listError}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void loadCards()}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  // Returning or newly issued cardholder: render Privy's CardSummaryView.
  if (cardId) {
    return (
      <View style={styles.cardDashboard}>
        <View style={styles.toolbar}>
          <Text style={styles.toolbarMeta}>
            {resolvedUsername ? `@${resolvedUsername}` : 'IRL Card'} ·{' '}
            {CARD_ENVIRONMENT}
          </Text>
          {needsApprovalRetry ? (
            <Pressable
              accessibilityRole="button"
              disabled={isApplying || isOpen}
              onPress={() => void handleCardSignUp()}
              style={styles.toolbarButton}
            >
              <Text style={styles.toolbarButtonText}>Finish card setup</Text>
            </Pressable>
          ) : null}
        </View>

        {syncError || actionError ? (
          <View style={styles.banner}>
            <Text accessibilityRole="alert" style={styles.bannerText}>
              {actionError ?? syncError}
            </Text>
            {syncError ? (
              <Pressable
                onPress={() =>
                  void syncPlayer({
                    username: resolvedUsername ?? undefined,
                    cardId,
                  })
                }
              >
                <Text style={styles.bannerRetry}>Retry sync</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.summaryContainer}>
          <CardSummaryView
            cardId={cardId}
            environment={CARD_ENVIRONMENT}
            onReplaced={(newCardId) => {
              setCardId(newCardId);
              void syncPlayer({
                username: resolvedUsername ?? undefined,
                cardId: newCardId,
              }).catch(() => {
                // Error surfaced via syncError banner.
              });
            }}
          />
        </View>
      </View>
    );
  }

  // New user without an IRL username yet: collect username before card application.
  if (!resolvedUsername) {
    return (
      <View style={styles.container}>
        <UsernameStep
          isSubmitting={isSyncing}
          onContinue={handleUsernameContinue}
          serverError={syncError ?? actionError}
        />
      </View>
    );
  }

  // Username is ready; present the IRL Card application screen.
  return (
    <View style={styles.applyContainer}>
      <View style={styles.applyCard}>
        <IrlCardEditorialHero />
        <Text style={styles.eyebrow}>STEP 2 OF 2</Text>
        <Text style={styles.title}>Apply for your IRL Card</Text>
        <Text style={styles.subtitle}>
          Get a virtual debit card backed by your Privy wallet. Complete quick
          disclosures and identity verification to start spending and earning
          IRL points.
        </Text>

        <View style={styles.metaList}>
          <Text style={styles.metaItem}>Member: @{resolvedUsername}</Text>
          <Text style={styles.metaItem}>
            Network: Tempo Moderato ({CARD_ENVIRONMENT})
          </Text>
          <Text style={styles.metaItem}>
            Includes balances, transactions, card controls & support
          </Text>
        </View>

        {actionError ? (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {actionError}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={isApplying || isOpen}
          onPress={() => void handleCardSignUp()}
          style={({ pressed }) => [
            styles.primaryButton,
            (pressed || isApplying || isOpen) && styles.primaryButtonDisabled,
          ]}
        >
          {isApplying || isOpen ? (
            <ActivityIndicator color={colors.accentText} />
          ) : (
            <Text style={styles.primaryButtonText}>Apply for IRL Card</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 24,
    gap: 14,
  },
  loadingText: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 14,
  },
  cardDashboard: {
    flex: 1,
    backgroundColor: colors.background,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  toolbarMeta: {
    color: colors.textMuted,
    fontFamily: typography.medium,
    fontSize: 13,
  },
  toolbarButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toolbarButtonText: {
    color: colors.accent,
    fontFamily: typography.medium,
    fontSize: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2A1616',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  bannerText: {
    flex: 1,
    color: colors.danger,
    fontFamily: typography.regular,
    fontSize: 13,
  },
  bannerRetry: {
    color: colors.accent,
    fontFamily: typography.semiBold,
    fontSize: 13,
  },
  summaryContainer: {
    flex: 1,
  },
  applyContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: 24,
  },
  applyCard: {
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
  metaList: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  metaItem: {
    color: colors.textMuted,
    fontFamily: typography.regular,
    fontSize: 13,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryButtonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: colors.accentText,
    fontFamily: typography.semiBold,
    fontSize: 15,
  },
  secondaryButton: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    color: colors.text,
    fontFamily: typography.medium,
    fontSize: 14,
  },
  errorText: {
    color: colors.danger,
    fontFamily: typography.medium,
    fontSize: 14,
    textAlign: 'center',
  },
});
