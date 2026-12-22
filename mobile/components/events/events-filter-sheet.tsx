import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ArrowRightIcon } from '@/components/icons/irl-icons';
import type { CityDto } from '@/lib/api';
import {
  DEFAULT_EVENT_FILTERS,
  getDateRangeLabel,
  type DateRangeOption,
  type DateRangePreset,
  type EventFilterState,
  type EventSortOrder,
} from '@/lib/events';
import { colors, typography } from '@/lib/theme';

export interface EventsFilterSheetProps {
  isOpen: boolean;
  initialSection?: 'city' | 'date' | null;
  filters: EventFilterState;
  cities: CityDto[];
  dateRangeOptions: DateRangeOption[];
  onClose: () => void;
  onApply: (next: EventFilterState) => void;
}

function CloseDarkIcon({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 5L19 19M19 5L5 19"
        stroke={colors.textOnLight}
        strokeWidth={2.4}
        strokeLinecap="square"
      />
    </Svg>
  );
}

/**
 * Filter & Sort bottom sheet matching Figma node `24:780` (`Events · Filter sheet`).
 * Uses pure React Native city picker + date presets (zero native rebuilds).
 */
export function EventsFilterSheet({
  isOpen,
  initialSection = null,
  filters,
  cities,
  dateRangeOptions,
  onClose,
  onApply,
}: EventsFilterSheetProps) {
  const insets = useSafeAreaInsets();
  const [draftCity, setDraftCity] = useState(filters.citySlug);
  const [draftDateRange, setDraftDateRange] = useState<DateRangePreset>(
    filters.dateRange
  );
  const [draftSortOrder, setDraftSortOrder] = useState<EventSortOrder>(
    filters.sortOrder
  );
  const [expanded, setExpanded] = useState<'city' | 'date' | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftCity(filters.citySlug);
      setDraftDateRange(filters.dateRange);
      setDraftSortOrder(filters.sortOrder);
      setExpanded(initialSection);
    }
  }, [isOpen, filters, initialSection]);

  const selectedCityName =
    draftCity === 'all'
      ? 'City'
      : (cities.find((c) => c.slug === draftCity)?.name ?? 'City');

  const selectedDateLabel =
    draftDateRange === 'all'
      ? 'Date Range'
      : getDateRangeLabel(draftDateRange, dateRangeOptions);

  const hasDraftFilters =
    draftCity !== DEFAULT_EVENT_FILTERS.citySlug ||
    draftDateRange !== DEFAULT_EVENT_FILTERS.dateRange ||
    draftSortOrder !== DEFAULT_EVENT_FILTERS.sortOrder;

  const handleSave = () => {
    onApply({
      citySlug: draftCity,
      dateRange: draftDateRange,
      sortOrder: draftSortOrder,
    });
    onClose();
  };

  const handleReset = () => {
    setDraftCity(DEFAULT_EVENT_FILTERS.citySlug);
    setDraftDateRange(DEFAULT_EVENT_FILTERS.dateRange);
    setDraftSortOrder(DEFAULT_EVENT_FILTERS.sortOrder);
    setExpanded(null);
  };

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={isOpen}
    >
      <View style={styles.backdrop}>
        <Pressable
          accessibilityLabel="Close filter sheet"
          onPress={onClose}
          style={StyleSheet.absoluteFillObject}
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
        >
          {/* Grabber */}
          <View style={styles.grabberRow}>
            <View style={styles.grabber} />
          </View>

          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Filter and sort</Text>
            <Pressable
              accessibilityLabel="Close filter and sort"
              accessibilityRole="button"
              hitSlop={8}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}
            >
              <CloseDarkIcon size={20} />
            </Pressable>
          </View>

          <ScrollView
            bounces={false}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {/* City dropdown */}
            <View style={styles.accordionGroup}>
              <Pressable
                accessibilityLabel="Filter by city"
                accessibilityRole="button"
                accessibilityState={{ expanded: expanded === 'city' }}
                onPress={() =>
                  setExpanded((cur) => (cur === 'city' ? null : 'city'))
                }
                style={({ pressed }) => [
                  styles.dropdownTrigger,
                  draftCity !== 'all' && styles.dropdownTriggerActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.dropdownLabel}>
                  {selectedCityName}  {expanded === 'city' ? '▴' : '▾'}
                </Text>
              </Pressable>

              {expanded === 'city' ? (
                <View style={styles.optionsList}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setDraftCity('all');
                      setExpanded(null);
                    }}
                    style={[
                      styles.optionRow,
                      draftCity === 'all' && styles.optionRowSelected,
                    ]}
                  >
                    <Text style={styles.optionText}>ALL CITIES</Text>
                  </Pressable>
                  {cities.map((city) => {
                    const isSelected = draftCity === city.slug;
                    return (
                      <Pressable
                        key={city.id}
                        accessibilityRole="button"
                        onPress={() => {
                          setDraftCity(city.slug);
                          setExpanded(null);
                        }}
                        style={[
                          styles.optionRow,
                          isSelected && styles.optionRowSelected,
                        ]}
                      >
                        <Text style={styles.optionText}>
                          {city.name.toUpperCase()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            {/* Date Range preset dropdown */}
            <View style={styles.accordionGroup}>
              <Pressable
                accessibilityLabel="Filter by date range"
                accessibilityRole="button"
                accessibilityState={{ expanded: expanded === 'date' }}
                onPress={() =>
                  setExpanded((cur) => (cur === 'date' ? null : 'date'))
                }
                style={({ pressed }) => [
                  styles.dropdownTrigger,
                  draftDateRange !== 'all' && styles.dropdownTriggerActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.dropdownLabel}>
                  {selectedDateLabel}  {expanded === 'date' ? '▴' : '▾'}
                </Text>
              </Pressable>

              {expanded === 'date' ? (
                <View style={styles.optionsList}>
                  {dateRangeOptions.map((option) => {
                    const isSelected = draftDateRange === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="button"
                        onPress={() => {
                          setDraftDateRange(option.value);
                          setExpanded(null);
                        }}
                        style={[
                          styles.optionRow,
                          isSelected && styles.optionRowSelected,
                        ]}
                      >
                        <Text style={styles.optionText}>
                          {option.label.toUpperCase()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            {/* Sort by */}
            <Text style={styles.sortHeading}>Sort by</Text>

            <View style={styles.sortRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: draftSortOrder === 'asc' }}
                onPress={() => setDraftSortOrder('asc')}
                style={({ pressed }) => [
                  styles.sortPill,
                  draftSortOrder === 'asc' && styles.sortPillActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.sortPillText}>DATE ASCENDING</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: draftSortOrder === 'desc' }}
                onPress={() => setDraftSortOrder('desc')}
                style={({ pressed }) => [
                  styles.sortPill,
                  draftSortOrder === 'desc' && styles.sortPillActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.sortPillText}>DATE DESCENDING</Text>
              </Pressable>
            </View>

            {/* SAVE CTA */}
            <Pressable
              accessibilityLabel="Save filters"
              accessibilityRole="button"
              onPress={handleSave}
              style={({ pressed }) => [
                styles.saveButton,
                pressed && styles.saveButtonPressed,
              ]}
            >
              <Text style={styles.saveLabel}>SAVE</Text>
              <ArrowRightIcon color={colors.surfaceLight} size={20} />
            </Pressable>

            {hasDraftFilters ? (
              <Pressable
                accessibilityLabel="Reset filters"
                accessibilityRole="button"
                onPress={handleReset}
                style={({ pressed }) => [
                  styles.resetButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.resetText}>Reset filters</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surfaceLight,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 9,
    maxHeight: '82%',
  },
  grabberRow: {
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grabber: {
    width: 32,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.grabberLight,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 13,
  },
  headerTitle: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 24,
    lineHeight: 28,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  bodyContent: {
    gap: 13,
    paddingBottom: 8,
  },
  accordionGroup: {
    gap: 6,
  },
  dropdownTrigger: {
    height: 42,
    borderRadius: 4,
    backgroundColor: colors.surfaceLightMuted,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  dropdownTriggerActive: {
    borderWidth: 1,
    borderColor: colors.textOnLight,
  },
  dropdownLabel: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
  },
  optionsList: {
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.dividerLight,
    overflow: 'hidden',
  },
  optionRow: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: colors.surfaceLight,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.dividerLight,
  },
  optionRowSelected: {
    backgroundColor: colors.accent,
  },
  optionText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 12,
    letterSpacing: 0.4,
  },
  sortHeading: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 14,
    marginTop: 2,
  },
  sortRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sortPill: {
    flex: 1,
    height: 42,
    borderRadius: 4,
    backgroundColor: colors.surfaceLightMuted,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  sortPillActive: {
    backgroundColor: colors.accent,
  },
  sortPillText: {
    color: colors.textOnLight,
    fontFamily: typography.bold,
    fontSize: 13,
  },
  saveButton: {
    height: 44,
    backgroundColor: colors.textOnLight,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  saveButtonPressed: {
    opacity: 0.85,
  },
  saveLabel: {
    color: colors.surfaceLight,
    fontFamily: typography.bold,
    fontSize: 15,
    letterSpacing: 0.5,
  },
  resetButton: {
    alignSelf: 'center',
    paddingVertical: 6,
  },
  resetText: {
    color: colors.textOnLightMuted,
    fontFamily: typography.regular,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.72,
  },
});
