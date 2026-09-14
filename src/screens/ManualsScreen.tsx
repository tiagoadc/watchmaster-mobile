import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { FileText, Download } from 'lucide-react-native';
import { supabase } from '../integrations/supabase/client';
import { ScreenLayout } from '../components/ScreenLayout';

type Manual = {
  id: string;
  brand: string;
  file_url: string;
};

export function ManualsScreen() {
  const { data: manuals, isLoading } = useQuery({
    queryKey: ['manuals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('manuals' as never)
        .select('*')
        .order('brand', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Manual[];
    },
  });

  const openManual = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o manual.');
    }
  };

  return (
    <ScreenLayout title="Manuais Digitais" showBack>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-4 pt-4">
          <Text className="text-secondary text-sm mb-6">
            Encontre e baixe os manuais em PDF das principais marcas catalogadas.
          </Text>

          {isLoading ? (
            <View className="py-16 items-center">
              <ActivityIndicator size="large" color="#A88B4A" />
            </View>
          ) : !manuals?.length ? (
            <Text className="text-secondary text-center py-12">
              Nenhum manual cadastrado no momento.
            </Text>
          ) : (
            manuals.map((manual) => (
              <View
                key={manual.id}
                className="bg-[#E8DCC4] border border-[rgba(13,40,24,0.15)] rounded-xl p-4 mb-3 flex-row items-center"
              >
                <View className="w-10 h-10 rounded-full bg-[rgba(13,40,24,0.15)] items-center justify-center mr-3">
                  <FileText size={20} color="#5C584E" />
                </View>
                <View className="flex-1">
                  <Text className="text-primary font-semibold">{manual.brand}</Text>
                  <Text className="text-secondary text-xs">
                    Manual do Proprietário · PDF
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => openManual(manual.file_url)}
                  className="flex-row items-center gap-1 border border-[rgba(13,40,24,0.15)] px-3 py-2 rounded-lg"
                >
                  <Download size={14} color="#A88B4A" />
                  <Text className="text-[#A88B4A] text-xs font-medium">PDF</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ScreenLayout>
  );
}
