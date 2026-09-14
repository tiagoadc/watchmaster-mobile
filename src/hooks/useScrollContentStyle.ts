import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_HEIGHT, TAB_BAR_BOTTOM_GAP } from '../components/FloatingTabBar';

type ScrollContentStyleOptions = {
  /** Aplica padding abaixo da status bar. Desative em telas com hero edge-to-edge. */
  includeTop?: boolean;
  extraBottom?: number;
  backgroundColor?: string;
};

export function useScrollContentStyle(options: ScrollContentStyleOptions = {}) {
  const insets = useSafeAreaInsets();
  const { includeTop = true, extraBottom = 0, backgroundColor } = options;

  return useMemo(
    () => ({
      flexGrow: 1 as const,
      ...(includeTop ? { paddingTop: insets.top + 8 } : null),
      paddingBottom:
        TAB_BAR_HEIGHT + TAB_BAR_BOTTOM_GAP + insets.bottom + 16 + extraBottom,
      ...(backgroundColor ? { backgroundColor } : null),
    }),
    [backgroundColor, extraBottom, includeTop, insets.bottom, insets.top],
  );
}

export function useScreenInsets() {
  const insets = useSafeAreaInsets();

  return {
    top: insets.top,
    bottom: insets.bottom,
  };
}
