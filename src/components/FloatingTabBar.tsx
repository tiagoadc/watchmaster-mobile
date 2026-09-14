import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  Home,
  Watch,
  User,
  Ellipsis,
  Heart,
  Users,
  PieChart,
  Calendar,
  Percent,
  Newspaper,
  type LucideIcon,
} from 'lucide-react-native';
import { useTabBarScroll } from '../contexts/TabBarScrollContext';
import { typography } from '../lib/typography';
import { colors, radii } from '../theme';

type TabRoute = {
  name: string;
  label: string;
  Icon: LucideIcon;
};

const PRIMARY_ROUTES: TabRoute[] = [
  { name: 'HomeTab', label: 'Início', Icon: Home },
  { name: 'CollectionTab', label: 'Coleção', Icon: Watch },
  { name: 'FeedTab', label: 'Feed', Icon: Newspaper },
  { name: 'ProfileTab', label: 'Perfil', Icon: User },
];

const MORE_ROUTES: TabRoute[] = [
  { name: 'WishlistTab', label: 'Metas', Icon: Heart },
  { name: 'CommunityTab', label: 'Comunidade', Icon: Users },
  { name: 'InsightsTab', label: 'Insights', Icon: PieChart },
  { name: 'EventsTab', label: 'Confraria', Icon: Calendar },
  { name: 'CouponsTab', label: 'Benefícios', Icon: Percent },
];

const MORE_ROUTE_NAMES = new Set(MORE_ROUTES.map((route) => route.name));

export const TAB_BAR_HEIGHT = 56;
export const TAB_BAR_BOTTOM_GAP = 10;

function NavSurface({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return <View style={[styles.navSurface, style]}>{children}</View>;
}

function TabButton({
  active,
  onPress,
  Icon,
  accessibilityLabel,
}: {
  active: boolean;
  onPress: () => void;
  Icon: LucideIcon;
  accessibilityLabel: string;
}) {
  return (
    <TouchableOpacity
      style={styles.tabButton}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
    >
      {active ? <View style={styles.activeMark} /> : null}
      <Icon
        size={20}
        color={active ? colors.gold : colors.ivory}
        strokeWidth={active ? 1.8 : 1.5}
      />
    </TouchableOpacity>
  );
}

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { expansion, resetRouteScroll } = useTabBarScroll();
  const [menuOpen, setMenuOpen] = useState(false);

  const currentRoute = state.routes[state.index]?.name ?? 'HomeTab';
  const isMoreActive = MORE_ROUTE_NAMES.has(currentRoute);
  const bottomOffset = insets.bottom + TAB_BAR_BOTTOM_GAP;

  const animatedBarStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(expansion.value, [0, 1], [0.84, 1], Extrapolation.CLAMP),
      },
      {
        translateY: interpolate(expansion.value, [0, 1], [14, 0], Extrapolation.CLAMP),
      },
    ],
    opacity: interpolate(expansion.value, [0, 1], [0.82, 1], Extrapolation.CLAMP),
    maxWidth: interpolate(expansion.value, [0, 1], [330, 410], Extrapolation.CLAMP),
    height: interpolate(expansion.value, [0, 1], [46, TAB_BAR_HEIGHT], Extrapolation.CLAMP),
  }));

  useEffect(() => {
    resetRouteScroll(currentRoute);
  }, [currentRoute, resetRouteScroll]);

  useEffect(() => {
    if (menuOpen) resetRouteScroll(currentRoute);
  }, [menuOpen, currentRoute, resetRouteScroll]);

  const navigateTo = (routeName: string) => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      navigation.navigate(routeName);
    });
  };

  return (
    <>
      {menuOpen ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable style={styles.overlay} onPress={() => setMenuOpen(false)} />
          <View
            style={[
              styles.menuAnchor,
              { bottom: bottomOffset + TAB_BAR_HEIGHT + 8, right: 24 },
            ]}
          >
            <Pressable onPress={(event) => event.stopPropagation()}>
              <NavSurface style={styles.menuSurface}>
                {MORE_ROUTES.map((route) => {
                  const active = currentRoute === route.name;
                  const Icon = route.Icon;
                  return (
                    <TouchableOpacity
                      key={route.name}
                      style={[styles.menuItem, active && styles.menuItemActive]}
                      onPress={() => navigateTo(route.name)}
                      activeOpacity={0.8}
                    >
                      <Icon
                        size={16}
                        color={active ? colors.gold : colors.ivory}
                        strokeWidth={1.6}
                      />
                      <Text style={[styles.menuLabel, active && styles.menuLabelActive]}>
                        {route.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </NavSurface>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View
        pointerEvents="box-none"
        style={[styles.wrapper, { bottom: bottomOffset, paddingHorizontal: 24 }]}
      >
        <Animated.View style={[styles.animatedBar, animatedBarStyle]}>
          <NavSurface style={styles.bar}>
            <View style={styles.barContent}>
              {PRIMARY_ROUTES.map((route) => {
                const active = currentRoute === route.name;
                return (
                  <TabButton
                    key={route.name}
                    active={active}
                    Icon={route.Icon}
                    accessibilityLabel={route.label}
                    onPress={() => navigateTo(route.name)}
                  />
                );
              })}

              <TabButton
                active={isMoreActive || menuOpen}
                Icon={Ellipsis}
                accessibilityLabel="Mais opções"
                onPress={() => setMenuOpen((open) => !open)}
              />
            </View>
          </NavSurface>
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  animatedBar: {
    width: '100%',
    maxWidth: 410,
    height: TAB_BAR_HEIGHT,
  },
  navSurface: {
    overflow: 'hidden',
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.borderDark,
    borderRadius: radii.lg,
  },
  bar: {
    flex: 1,
  },
  barContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabButton: {
    width: 52,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeMark: {
    position: 'absolute',
    left: 4,
    width: 2,
    height: 18,
    backgroundColor: colors.gold,
    borderRadius: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  menuAnchor: {
    position: 'absolute',
    minWidth: 190,
  },
  menuSurface: {
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: radii.md,
  },
  menuItemActive: {
    backgroundColor: colors.primaryLight,
  },
  menuLabel: {
    ...typography.nav,
    color: colors.ivory,
  },
  menuLabelActive: {
    color: colors.gold,
  },
});
