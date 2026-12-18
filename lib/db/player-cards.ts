import { supabase } from './client';
import type { PlayerCard, PlayerCardEnvironment } from '../types';

const PLAYER_CARD_COLUMNS = `
  id,
  player_id,
  card_id,
  environment,
  chain_id,
  asset,
  onboarded_at,
  updated_at
`;

export async function getPlayerCard(
  playerId: number,
  environment: PlayerCardEnvironment
): Promise<PlayerCard | null> {
  const { data, error } = await supabase
    .from('player_cards')
    .select(PLAYER_CARD_COLUMNS)
    .eq('player_id', playerId)
    .eq('environment', environment)
    .maybeSingle();

  if (error) throw error;
  return (data as PlayerCard | null) ?? null;
}

export async function upsertPlayerCard(input: {
  playerId: number;
  cardId: string;
  environment: PlayerCardEnvironment;
  chainId: string;
  asset: string;
}): Promise<PlayerCard> {
  const now = new Date().toISOString();
  const existing = await getPlayerCard(input.playerId, input.environment);

  if (existing) {
    const { data, error } = await supabase
      .from('player_cards')
      .update({
        card_id: input.cardId.trim(),
        chain_id: input.chainId.trim(),
        asset: input.asset.trim(),
        updated_at: now,
      })
      .eq('id', existing.id)
      .select(PLAYER_CARD_COLUMNS)
      .single();

    if (error) throw error;
    return data as PlayerCard;
  }

  const { data, error } = await supabase
    .from('player_cards')
    .insert({
      player_id: input.playerId,
      card_id: input.cardId.trim(),
      environment: input.environment,
      chain_id: input.chainId.trim(),
      asset: input.asset.trim(),
      onboarded_at: now,
      updated_at: now,
    })
    .select(PLAYER_CARD_COLUMNS)
    .single();

  if (error) throw error;
  return data as PlayerCard;
}
