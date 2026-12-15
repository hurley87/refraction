import { NextRequest } from 'next/server';
import {
  createOrUpdatePlayer,
  getPlayerByWallet,
  updatePlayerPoints,
} from '@/lib/db/players';
import { createOrGetLocation } from '@/lib/db/locations';
import {
  checkUserLocationCheckin,
  completeWantToTryCheckin,
  createLocationCheckin,
} from '@/lib/db/checkins';
import type { Player, Location } from '@/lib/types';
import {
  trackCheckinCompleted,
  trackPointsEarned,
  resolveServerIdentity,
} from '@/lib/analytics';
import { setUserProperties as setUserPropertiesServer } from '@/lib/analytics/server';
import { checkAndTrackTierProgression } from '@/lib/tier-progression';
import {
  sanitizeOptionalVarchar,
  sanitizeString,
} from '@/lib/utils/validation';
import { sameWalletAddress } from '@/lib/utils/wallets';
import { apiSuccess, apiError } from '@/lib/api/response';
import { resolveEmailWithPrivyFallback } from '@/lib/api/privy';
import { syncCampaignMonitorOnFirstCheckin } from '@/lib/campaign-monitor/sync-on-first-checkin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      walletAddress,
      email: bodyEmail,
      username,
      locationData,
      comment,
      imageUrl,
    } = body;

    // Validate required fields
    if (!walletAddress || !locationData) {
      return apiError('Wallet address and location data are required', 400);
    }

    // Validate location data
    const { place_id, name, address, lat, lon, context } = locationData;

    const sanitizedPlaceId = sanitizeString(place_id);
    const sanitizedName = sanitizeString(name) ?? sanitizeString(place_id);
    const sanitizedAddress = sanitizeString(address) ?? sanitizedName; // Fallback to name if address not provided
    const sanitizedContext =
      sanitizeString(context) ??
      (context && typeof context === 'object'
        ? sanitizeString(JSON.stringify(context))
        : undefined);

    // Validate and parse latitude and longitude
    // Check that lat and lon are provided (not null/undefined) but allow 0 as valid
    if (
      lat === null ||
      lat === undefined ||
      lon === null ||
      lon === undefined
    ) {
      return apiError('Invalid location data', 400);
    }

    const parsedLat =
      typeof lat === 'string' || typeof lat === 'number'
        ? parseFloat(String(lat))
        : NaN;
    const parsedLon =
      typeof lon === 'string' || typeof lon === 'number'
        ? parseFloat(String(lon))
        : NaN;

    if (
      !sanitizedPlaceId ||
      !sanitizedName ||
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLon) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLon < -180 ||
      parsedLon > 180
    ) {
      return apiError('Invalid location data', 400);
    }

    // Create or update player
    const email = await resolveEmailWithPrivyFallback(
      request,
      typeof bodyEmail === 'string' ? bodyEmail : undefined
    );
    const existingPlayer = await getPlayerByWallet(walletAddress);
    const hadStoredEmailBeforeCheckin = Boolean(existingPlayer?.email?.trim());

    const playerData: Omit<Player, 'id' | 'created_at' | 'updated_at'> = {
      wallet_address: walletAddress,
      email: email || undefined,
      username: username || undefined,
      total_points: 0, // Will be updated if this is a new player
    };

    const player = await createOrUpdatePlayer(playerData);

    // Create or get location (must record creator; legacy is_visible=false rows use gate below)
    // Check-in-created rows have no venue category; admins can assign one later.
    const locationInfo: Omit<Location, 'id' | 'created_at' | 'category'> = {
      place_id: sanitizedPlaceId,
      name: sanitizedName,
      address: sanitizedAddress,
      latitude: parsedLat,
      longitude: parsedLon,
      points_value: 100, // Each location is worth 100 points
      context: sanitizedContext,
      is_visible: true,
      creator_wallet_address: walletAddress.trim(),
      creator_username: sanitizeOptionalVarchar(username) ?? undefined,
    };

    const location = await createOrGetLocation(locationInfo);

    // Legacy: locations still marked hidden only allow the creator to check in.
    if (location.is_visible === false) {
      const creator = location.creator_wallet_address?.trim() ?? '';
      const requester = walletAddress.trim();
      if (!sameWalletAddress(creator, requester)) {
        return apiError('This spot is not available for check-ins', 403);
      }
    }

    const sanitizedComment =
      typeof comment === 'string' && comment.trim().length > 0
        ? comment.trim().slice(0, 500)
        : undefined;
    const sanitizedImageUrl =
      typeof imageUrl === 'string' && imageUrl.trim().length > 0
        ? imageUrl.trim()
        : undefined;

    // Check if user has already checked in at this location
    const existingCheckin = await checkUserLocationCheckin(
      player.id,
      location.id
    );

    if (existingCheckin && existingCheckin.visit_status !== 'want_to_try') {
      return apiError('You have already checked in at this spot', 409);
    }

    await syncCampaignMonitorOnFirstCheckin({
      playerId: player.id,
      email: email || player.email,
      username: sanitizeOptionalVarchar(username) ?? player.username,
      evmWalletAddress: walletAddress,
      source: '/api/location-checkin',
      hadStoredEmailBeforeCheckin,
    });

    const checkinFields = {
      points_earned: location.points_value,
      checkin_at: new Date().toISOString(),
      comment: sanitizedComment,
      image_url: sanitizedImageUrl,
    };
    const checkin = existingCheckin
      ? await completeWantToTryCheckin(existingCheckin.id!, checkinFields)
      : await createLocationCheckin({
          player_id: player.id,
          location_id: location.id,
          ...checkinFields,
        });

    // Update player points
    const previousPoints = player.total_points ?? 0;
    const updatedPlayer = await updatePlayerPoints(
      player.id,
      location.points_value
    );

    const distinctId = resolveServerIdentity({
      email,
      walletAddress,
      playerId: player.id,
    });

    setUserPropertiesServer(distinctId, {
      $email: email,
      wallet_address: walletAddress,
    });

    // Track tier progression after points change
    const newPoints =
      updatedPlayer?.total_points ?? previousPoints + location.points_value;
    await checkAndTrackTierProgression(distinctId, previousPoints, newPoints);

    // Extract city from location context if available
    let city: string | undefined;
    try {
      const context = location.context ? JSON.parse(location.context) : {};
      city = context.city;
    } catch {
      // Context parsing failed, ignore
    }

    // Track analytics events
    trackCheckinCompleted(distinctId, {
      location_id: location.id!,
      city,
      venue: location.name,
      points: location.points_value,
      checkin_type: 'location',
    });

    trackPointsEarned(distinctId, {
      activity_type: 'daily_checkin',
      amount: location.points_value,
      description: `Location check-in: ${location.name}`,
    });

    return apiSuccess(
      {
        checkin,
        player: updatedPlayer,
        location,
        pointsEarned: location.points_value,
      },
      `Congratulations! You earned ${location.points_value} points!`
    );
  } catch (error) {
    console.error('Location checkin API error:', error);
    return apiError('Failed to check in at this spot', 500);
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const walletAddress = searchParams.get('walletAddress');

    if (!walletAddress) {
      return apiError('Wallet address is required', 400);
    }

    const player = await getPlayerByWallet(walletAddress);

    if (!player) {
      return apiError('Player not found', 404);
    }

    return apiSuccess({ player });
  } catch (error) {
    console.error('Get player API error:', error);
    return apiError('Failed to get player data', 500);
  }
}
