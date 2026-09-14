import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useRoute } from '@react-navigation/native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import {
  clamp,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

type TabBarScrollContextValue = {
  expansion: SharedValue<number>;
  handleScroll: (event: NativeSyntheticEvent<NativeScrollEvent>, routeName: string) => void;
  expandTabBar: () => void;
  resetRouteScroll: (routeName: string) => void;
};

const TabBarScrollContext = createContext<TabBarScrollContextValue | null>(null);

const SCROLL_SENSITIVITY = 110;

export function TabBarScrollProvider({ children }: { children: ReactNode }) {
  const expansion = useSharedValue(1);
  const lastScrollYByRoute = useRef<Record<string, number>>({});

  const expandTabBar = useCallback(() => {
    expansion.value = withSpring(1, { damping: 20, stiffness: 220 });
  }, [expansion]);

  const resetRouteScroll = useCallback((routeName: string) => {
    lastScrollYByRoute.current[routeName] = 0;
    expandTabBar();
  }, [expandTabBar]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>, routeName: string) => {
      const y = event.nativeEvent.contentOffset.y;
      const lastY = lastScrollYByRoute.current[routeName] ?? 0;

      if (y <= 0) {
        expansion.value = withSpring(1, { damping: 20, stiffness: 220 });
        lastScrollYByRoute.current[routeName] = 0;
        return;
      }

      const diff = y - lastY;
      lastScrollYByRoute.current[routeName] = y;

      if (Math.abs(diff) < 0.5) return;

      // Scroll para baixo (conteúdo sobe) encolhe; scroll para cima expande.
      const next = clamp(expansion.value - diff / SCROLL_SENSITIVITY, 0, 1);
      expansion.value = next;
    },
    [expansion],
  );

  const value = useMemo(
    () => ({
      expansion,
      handleScroll,
      expandTabBar,
      resetRouteScroll,
    }),
    [expansion, handleScroll, expandTabBar, resetRouteScroll],
  );

  return (
    <TabBarScrollContext.Provider value={value}>{children}</TabBarScrollContext.Provider>
  );
}

export function useTabBarScroll() {
  const context = useContext(TabBarScrollContext);
  if (!context) {
    throw new Error('useTabBarScroll must be used within TabBarScrollProvider');
  }
  return context;
}

export function useTabBarOnScroll() {
  const route = useRoute();
  const context = useContext(TabBarScrollContext);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      context?.handleScroll(event, route.name);
    },
    [context, route.name],
  );

  if (!context) {
    return {
      scrollEventThrottle: 16 as const,
    };
  }

  return {
    onScroll,
    scrollEventThrottle: 16 as const,
  };
}
