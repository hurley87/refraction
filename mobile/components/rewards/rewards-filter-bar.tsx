import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatPerkTypeLabel } from '@/lib/rewards';
import { colors, typography } from '@/lib/theme';

export type ActiveRewardsDropdown = 'city' | 'type' | null;

export interface RewardsFilterBarProps {
  selectedCity: string;
  selectedType: string;
  cities: readonly string[];
  types: readonly string[];
  openDropdown: ActiveRewardsDropdown;
  onToggleDropdown: (which: 'city' | 'type') => void;
  onSelectCity: (city: string) => void;
  onSelectType: (type: string) => void;
}

/**
 * Side-by-side `ALL CITIES ▾` and `ALL TYPES ▾` filter controls with inline
 * `#FFF450`-highlighted selector list matching Figma nodes `24:553`–`24:557`.
 */
export function RewardsFilterBar({
  selectedCity,
  selectedType,
  cities,
  types,
  openDropdown,
  onToggleDropdown,
  onSelectCity,
  onSelectType,
}: RewardsFilterBarProps) {
  if (cities.length === 0 && types.length === 0) {
    return null;
  }

  const cityTriggerLabel =
    selectedCity === 'all' ? 'ALL CITIES' : selectedCity.toUpperCase();
  const typeTriggerLabel =
    selectedType === 'all'
      ? 'ALL TYPES'
      : formatPerkTypeLabel(selectedType).toUpperCase();

  const cityOptions = [
    { value: 'all', label: 'All cities' },
    ...cities.map((city) => ({ value: city, label: city })),
  ];

  const typeOptions = [
    { value: 'all', label: 'All types' },
    ...types.map((type) => ({ value: type, label: formatPerkTypeLabel(type) })),
  ];

  const activeOptions =
    openDropdown === 'city'
      ? cityOptions
      : openDropdown === 'type'
        ? typeOptions
        : [];
  const activeValue = openDropdown === 'city' ? selectedCity : selectedType;

  return (
    <View style={styles.container}>
      <View style={styles.triggersRow}>
        {cities.length > 0 ? (
          <Pressable
            accessibilityLabel="Filter rewards by city"
            accessibilityRole="button"
            accessibilityState={{ expanded: openDropdown === 'city' }}
            onPress={() => onToggleDropdown('city')}
            style={({ pressed }) => [
              styles.trigger,
              selectedCity !== 'all' && styles.triggerActive,
              pressed && styles.pressed,
            ]}
          >
            <Text numberOfLines={1} style={styles.triggerText}>
              {`${cityTriggerLabel}  ${openDropdown === 'city' ? '▴' : '▾'}`}
            </Text>
          </Pressable>
        ) : null}

        {types.length > 0 ? (
          <Pressable
            accessibilityLabel="Filter rewards by type"
            accessibilityRole="button"
            accessibilityState={{ expanded: openDropdown === 'type' }}
            onPress={() => onToggleDropdown('type')}
            style={({ pressed }) => [
              styles.trigger,
              selectedType !== 'all' && styles.triggerActive,
              pressed && styles.pressed,
            ]}
          >
            <Text numberOfLines={1} style={styles.triggerText}>
              {`${typeTriggerLabel}  ${openDropdown === 'type' ? '▴' : '▾'}`}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {openDropdown && activeOptions.length > 0 ? (
        <View style={styles.dropdownList}>
          {activeOptions.map((option) => {
            const isSelected = option.value === activeValue;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() =>
                  openDropdown === 'city'
                    ? onSelectCity(option.value)
                    : onSelectType(option.value)
                }
                style={({ pressed }) => [
                  styles.optionRow,
                  isSelected && styles.optionRowSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    isSelected && styles.optionTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
                {isSelected ? <Text style={styles.checkmark}>✓</Text> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 6,
    backgroundColor: colors.surfaceLight,
  },
  triggersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  trigger: {
    flex: 1,
    height: 42,
    borderRadius: 4,
    backgroundColor: colors.surfaceLightMuted,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  triggerActive: {
    backgroundColor: colors.accent,
  },
  triggerText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  dropdownList: {
    gap: 5,
    paddingTop: 2,
  },
  optionRow: {
    height: 43,
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceLightMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionRowSelected: {
    backgroundColor: colors.accent,
  },
  optionText: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 15,
  },
  optionTextSelected: {
    fontFamily: typography.bold,
  },
  checkmark: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.78,
  },
});
