import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { PieChart, BarChart } from 'react-native-gifted-charts';
import { DollarSign, Watch, TrendingUp, PieChart as PieIcon, BarChart3 } from 'lucide-react-native';
import { useWatches } from '../hooks/useWatches';
import { formatCurrency } from '../lib/format';
import { BAR_COLORS, PIE_COLORS, computeInsightsData } from '../lib/insights';
import { ScreenTitle } from '../components/ScreenTitle';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';

const BG = '#F5F0E7';
const SURFACE = '#E8DCC4';

export function InsightsScreen() {
  const { watches, isLoading } = useWatches();
  const tabBarScrollProps = useTabBarOnScroll();
  const scrollContentStyle = useScrollContentStyle({ backgroundColor: BG });
  const { width } = useWindowDimensions();
  const chartWidth = width - 64;

  const insights = useMemo(() => computeInsightsData(watches), [watches]);

  const pieData = insights.brandDistribution.map((item, index) => ({
    value: item.value,
    color: PIE_COLORS[index % PIE_COLORS.length],
    text: item.name,
  }));

  const barData = insights.valueDistribution.map((item, index) => ({
    value: item.total_value,
    label: item.name.length > 8 ? `${item.name.slice(0, 8)}…` : item.name,
    frontColor: BAR_COLORS[index % BAR_COLORS.length],
  }));

  return (
    <View className="flex-1" style={{ backgroundColor: BG }}>
      <ScrollView
        style={{ backgroundColor: BG }}
        contentContainerStyle={scrollContentStyle}
        contentInsetAdjustmentBehavior="never"
        {...tabBarScrollProps}
      >
        <View className="px-4 pt-2">
          <ScreenTitle className="mb-2">Relatórios</ScreenTitle>
          <Text className="text-secondary text-sm mb-8">
            Visão consolidada da sua coleção
          </Text>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : (
            <>
              <View className="gap-4 mb-8">
                <View
                  className="rounded-xl p-5 border border-[rgba(13,40,24,0.15)]"
                  style={{ backgroundColor: SURFACE }}
                >
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-secondary text-sm">Patrimônio Estimado</Text>
                    <DollarSign size={18} color="#A88B4A" />
                  </View>
                  <Text className="text-3xl font-bold" style={{ color: '#121212' }}>
                    {formatCurrency(insights.estimatedValueCents)}
                  </Text>
                  <Text className="text-secondary text-xs mt-2">
                    Soma de todas as peças cadastradas
                  </Text>
                </View>

                <View className="flex-row gap-3">
                  <View
                    className="flex-1 rounded-xl p-4 border border-[rgba(13,40,24,0.15)]"
                    style={{ backgroundColor: SURFACE }}
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-secondary text-xs">Acervo Ativo</Text>
                      <Watch size={16} color="#A88B4A" />
                    </View>
                    <Text className="text-primary text-2xl font-bold">
                      {insights.totalPieces}
                    </Text>
                    <Text className="text-secondary text-xs mt-1">
                      {insights.brandsCount} marcas
                    </Text>
                  </View>

                  <View
                    className="flex-1 rounded-xl p-4 border border-[rgba(13,40,24,0.15)]"
                    style={{ backgroundColor: SURFACE }}
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-secondary text-xs">
                        Performance ({insights.currentYear})
                      </Text>
                      <TrendingUp size={16} color="#0D2818" />
                    </View>
                    <Text className="text-brand text-2xl font-bold">
                      +{insights.piecesAddedThisYear}
                    </Text>
                    <Text className="text-secondary text-xs mt-1">Novas peças</Text>
                  </View>
                </View>
              </View>

              <View
                className="rounded-xl p-5 mb-6 border border-[rgba(13,40,24,0.15)]"
                style={{ backgroundColor: SURFACE }}
              >
                <View className="flex-row items-center gap-2 mb-1">
                  <PieIcon size={18} color="#A88B4A" />
                  <Text className="text-primary font-bold text-lg">
                    Distribuição por Marcas
                  </Text>
                </View>
                <Text className="text-secondary text-xs mb-4">
                  Volume de relógios agrupados por fabricante
                </Text>

                {insights.totalPieces === 0 ? (
                  <Text className="text-secondary text-sm py-8 text-center">
                    Coleção vazia.
                  </Text>
                ) : (
                  <>
                    <View
                      className="items-center py-4 rounded-xl"
                      style={{ backgroundColor: BG }}
                    >
                      <PieChart
                        data={pieData}
                        donut
                        radius={90}
                        innerRadius={60}
                        innerCircleColor={SURFACE}
                        backgroundColor={BG}
                        centerLabelComponent={() => (
                          <View className="items-center">
                            <Text className="text-primary font-bold text-xl">
                              {insights.totalPieces}
                            </Text>
                            <Text className="text-secondary text-xs">peças</Text>
                          </View>
                        )}
                      />
                    </View>
                    <View className="flex-row flex-wrap gap-3 justify-center mt-4">
                      {insights.brandDistribution.map((entry, idx) => (
                        <View key={entry.name} className="flex-row items-center gap-1.5">
                          <View
                            className="w-2.5 h-2.5 rounded-full"
                            style={{
                              backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                            }}
                          />
                          <Text className="text-secondary text-xs">
                            {entry.name} ({entry.value})
                          </Text>
                        </View>
                      ))}
                    </View>
                  </>
                )}
              </View>

              <View
                className="rounded-xl p-5 mb-6 border border-[rgba(13,40,24,0.15)]"
                style={{ backgroundColor: SURFACE }}
              >
                <View className="flex-row items-center gap-2 mb-1">
                  <BarChart3 size={18} color="#A88B4A" />
                  <Text className="text-primary font-bold text-lg">
                    Patrimônio por Marca
                  </Text>
                </View>
                <Text className="text-secondary text-xs mb-4">
                  Onde está concentrado o valor da sua coleção
                </Text>

                {insights.estimatedValueCents === 0 ? (
                  <Text className="text-secondary text-sm py-8 text-center">
                    Cadastre o valor dos relógios.
                  </Text>
                ) : (
                  <View className="rounded-xl py-2" style={{ backgroundColor: BG }}>
                    <BarChart
                      data={barData}
                      width={chartWidth}
                      barWidth={28}
                      spacing={18}
                      roundedTop
                      hideRules
                      xAxisThickness={0}
                      yAxisThickness={0}
                      backgroundColor={BG}
                      rulesColor="rgba(13,40,24,0.15)"
                      yAxisTextStyle={{ color: '#5C584E', fontSize: 10 }}
                      xAxisLabelTextStyle={{ color: '#5C584E', fontSize: 9 }}
                      noOfSections={4}
                      maxValue={
                        Math.max(...barData.map((b) => b.value), 1) * 1.2
                      }
                    />
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
