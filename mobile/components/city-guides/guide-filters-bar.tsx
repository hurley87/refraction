import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GLOBAL_CITY, type GuidesHubTab } from '@/lib/guides';
import { colors, typography } from '@/lib/theme';

export interface GuideFiltersBarProps {
  selectedTab: GuidesHubTab;
  onTabChange: (tab: GuidesHubTab) => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  cities: readonly string[];
  hasGlobal: boolean;
  isCityDropdownOpen: boolean;
  onToggleCityDropdown: () => void;
}

/**
 * Underline section tabs (`City Guides` / `Editorial`) and inline expandable
 * city selector matching Figma nodes `24:240`–`24:249` and `24:317`–`24:339`.
 */
export function GuideFiltersBar({
  selectedTab,
  onTabChange,
  selectedCity,
  onCityChange,
  cities,
  hasGlobal,
  isCityDropdownOpen,
  onToggleCityDropdown,
}: GuideFiltersBarProps) {
  const showCitySelector = cities.length > 0 || hasGlobal;
  const triggerLabel =
    selectedCity === 'all' ? 'ALL CITIES' : selectedCity.toUpperCase();

  const cityOptions: Array<{ value: string; label: string }> = [
    { value: 'all', label: 'All cities' },
    ...(hasGlobal ? [{ value: GLOBAL_CITY, label: GLOBAL_CITY }] : []),
    ...cities.map((city) => ({ value: city, label: city })),
  ];

  return (
    <View style={styles.container}>
      <View style={styles.tabsRow}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: selectedTab === 'guides' }}
          onPress={() => onTabChange('guides')}
          style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'guides' && styles.tabTextActive,
            ]}
          >
            City Guides
          </Text>
          <View
            style={[
              styles.tabUnderline,
              selectedTab === 'guides' && styles.tabUnderlineActive,
            ]}
          />
        </Pressable>

        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: selectedTab === 'editorial' }}
          onPress={() => onTabChange('editorial')}
          style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === 'editorial' && styles.tabTextActive,
            ]}
          >
            Editorial
          </Text>
          <View
            style={[
              styles.tabUnderline,
              selectedTab === 'editorial' && styles.tabUnderlineActive,
            ]}
          />
        </Pressable>
      </View>

      {showCitySelector ? (
        <View style={styles.selectorWrap}>
          <Pressable
            accessibilityLabel="Filter guides by city"
            accessibilityRole="button"
            accessibilityState={{ expanded: isCityDropdownOpen }}
            onPress={onToggleCityDropdown}
            style={({ pressed }) => [
              styles.selectorTrigger,
              pressed && styles.pressed,
            ]}
          >
            <Text numberOfLines={1} style={styles.selectorTriggerText}>
              {`${triggerLabel}  ${isCityDropdownOpen ? '▴' : '▾'}`}
            </Text>
          </Pressable>

          {isCityDropdownOpen ? (
            <View style={styles.dropdownList}>
              {cityOptions.map((option) => {
                const isSelected = option.value === selectedCity;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => onCityChange(option.value)}
                    style={({ pressed }) => [
                      styles.dropdownRow,
                      isSelected && styles.dropdownRowSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dropdownRowText,
                        isSelected && styles.dropdownRowTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                    {isSelected ? (
                      <Text style={styles.checkmark}>✓</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: colors.surfaceLight,
    gap: 6,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    height: 43,
  },
  tab: {
    minWidth: 74,
    paddingVertical: 6,
    gap: 7,
  },
  tabText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.bold,
    fontSize: 12,
    lineHeight: 16,
  },
  tabTextActive: {
    color: colors.textOnLight,
  },
  tabUnderline: {
    height: 2,
    width: 67,
    backgroundColor: 'transparent',
  },
  tabUnderlineActive: {
    backgroundColor: colors.textOnLight,
  },
  selectorWrap: {
    gap: 5,
  },
  selectorTrigger: {
    height: 42,
    borderRadius: 4,
    backgroundColor: colors.surfaceLightMuted,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  selectorTriggerText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
    letterSpacing: 0.3,
  },
  dropdownList: {
    gap: 5,
  },
  dropdownRow: {
    height: 43,
    paddingHorizontal: 12,
    backgroundColor: colors.surfaceLightMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownRowSelected: {
    backgroundColor: colors.accent,
  },
  dropdownRowText: {
    color: colors.textOnLight,
    fontFamily: typography.regular,
    fontSize: 16,
  },
  dropdownRowTextSelected: {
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
