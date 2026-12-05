import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
  Pressable,
  Image,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  LogOut,
  FileText,
  Shield,
  Users,
  Camera,
  Crown,
  Watch,
  Mail,
  LayoutGrid,
} from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../integrations/supabase/client';
import { getAuthErrorMessage } from '../lib/authErrors';
import { UserAvatar } from '../components/UserAvatar';
import { useProfileFriends } from '../hooks/useProfileFriends';
import { useWatches } from '../hooks/useWatches';
import { useTabBarOnScroll } from '../contexts/TabBarScrollContext';
import { useScrollContentStyle } from '../hooks/useScrollContentStyle';
import { TAB_BAR_BOTTOM_GAP, TAB_BAR_HEIGHT } from '../components/FloatingTabBar';
import { useSubscription } from '../hooks/useSubscription';
import { HeaderActionButtons } from '../components/HeaderActionButtons';
import { WatchDetailModal } from '../components/WatchDetailModal';
import { Button } from '../components/ui/Button';
import { TextField } from '../components/ui/TextField';
import { colors, radii } from '../theme';
import { typography } from '../lib/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Watch as WatchType } from '../types/watch';

const SCHEMA_CACHE_MISSING_COLUMN = 'PGRST204';
const POSTGRES_UNDEFINED_COLUMN = '42703';
const isMissingColumnError = (code: string) =>
  code === SCHEMA_CACHE_MISSING_COLUMN || code === POSTGRES_UNDEFINED_COLUMN;

const GENDER_OPTIONS: { value: 'male' | 'female' | 'other'; label: string }[] = [
  { value: 'male', label: 'Homem' },
  { value: 'female', label: 'Mulher' },
  { value: 'other', label: 'Outro' },
];

function StatButton({
  value,
  label,
  onPress,
}: {
  value: string | number;
  label: string;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.stat} disabled={!onPress}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

export function ProfileScreen({ navigation }: { navigation: any }) {
  const { user, profile, refreshProfile, logout } = useAuth();
  const { hasPaidSubscription, premiumEnabled, isTrial, expiresAt, requirePremium } =
    useSubscription();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tabBarScrollProps = useTabBarOnScroll();
  const { data: friends = [], isLoading: friendsLoading } = useProfileFriends();
  const { watches } = useWatches();

  const [nickname, setNickname] = useState('');
  const [username, setUsername] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('other');
  const [isPublic, setIsPublic] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedWatch, setSelectedWatch] = useState<WatchType | null>(null);

  useEffect(() => {
    if (profile) {
      setNickname(profile.nickname || profile.name || '');
      setUsername(profile.username || '');
      setGender((profile.gender as 'male' | 'female' | 'other' | null) ?? 'other');
      setIsPublic(!!profile.is_public);
    }
  }, [profile]);

  const displayName =
    profile?.nickname ??
    profile?.name ??
    user?.email?.split('@')[0] ??
    'Colecionador';

  const usernameDisplay = profile?.username || username.trim() || 'usuario';

  const hasChanges = useMemo(() => {
    if (!profile) return false;
    const savedNickname = profile.nickname || profile.name || '';
    const savedUsername = profile.username || '';
    const savedGender =
      (profile.gender as 'male' | 'female' | 'other' | null) ?? 'other';
    return (
      nickname.trim() !== savedNickname ||
      username.trim().toLowerCase() !== savedUsername ||
      gender !== savedGender ||
      isPublic !== !!profile.is_public
    );
  }, [profile, nickname, username, gender, isPublic]);

  const saveBarBottom = TAB_BAR_HEIGHT + TAB_BAR_BOTTOM_GAP + insets.bottom + 8;
  const gridGap = 1;
  const cellSize = Math.floor(width / 3);

  const scrollContentStyle = useScrollContentStyle({
    extraBottom: isEditing && hasChanges ? 88 : 0,
  });

  const cancelEditing = () => {
    if (profile) {
      setNickname(profile.nickname || profile.name || '');
      setUsername(profile.username || '');
      setGender((profile.gender as 'male' | 'female' | 'other' | null) ?? 'other');
      setIsPublic(!!profile.is_public);
    }
    setIsEditing(false);
  };

  const pickAvatar = async () => {
    if (!user?.id) return;
    if (!requirePremium('editar a foto do perfil')) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permissão necessária', 'Permita acesso à galeria para alterar a foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) return;

    setIsUploading(true);
    try {
      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      const arrayBuffer = await response.arrayBuffer();
      const ext = asset.mimeType?.split('/')[1] ?? 'jpg';
      const path = `${user.id}/avatar_${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, arrayBuffer, {
          contentType: asset.mimeType ?? 'image/jpeg',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(path);

      const { error: updateError } = await supabase
        .from('profiles' as never)
        .update({ avatar_url: publicUrlData.publicUrl } as never)
        .eq('id', user.id);

      if (updateError) throw updateError;

      await refreshProfile();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível atualizar a foto.';
      Alert.alert('Erro', message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    if (!requirePremium('editar o perfil')) return;

    const trimmedUsername = username.trim().toLowerCase();
    if (trimmedUsername && !/^[a-z0-9._-]+$/.test(trimmedUsername)) {
      Alert.alert(
        'Username inválido',
        'Use apenas letras minúsculas, números, ponto, hífen ou underscore.',
      );
      return;
    }

    setIsSaving(true);
    try {
      const basePayload = {
        nickname: nickname.trim(),
        username: trimmedUsername || null,
        is_public: isPublic,
      };

      const { error } = await supabase
        .from('profiles' as never)
        .update({ ...basePayload, gender } as never)
        .eq('id', user.id);

      if (error) {
        const code = 'code' in error ? String(error.code) : '';
        if (isMissingColumnError(code)) {
          const fallback = await supabase
            .from('profiles' as never)
            .update(basePayload as never)
            .eq('id', user.id);
          if (fallback.error) throw fallback.error;
          await refreshProfile();
          setIsEditing(false);
          return;
        }
        if (code === '23505') {
          Alert.alert('Erro', 'Este username já está em uso.');
          return;
        }
        throw error;
      }

      await refreshProfile();
      setIsEditing(false);
    } catch {
      Alert.alert('Erro', 'Erro ao atualizar o perfil.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sair da conta', 'Tem certeza que deseja encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await logout();
          } catch (error) {
            Alert.alert('Erro ao sair', getAuthErrorMessage(error));
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={scrollContentStyle}
        contentInsetAdjustmentBehavior="never"
        {...tabBarScrollProps}
      >
        <View style={styles.topBar}>
          <Text style={styles.usernameTitle} numberOfLines={1}>
            {usernameDisplay}
          </Text>
          <HeaderActionButtons />
        </View>

        <View style={styles.identityRow}>
          <Pressable onPress={pickAvatar} disabled={isUploading} style={styles.avatarWrap}>
            <UserAvatar avatarUrl={profile?.avatar_url} gender={profile?.gender} size={86} />
            <View style={styles.cameraBadge}>
              {isUploading ? (
                <ActivityIndicator size="small" color={colors.ivoryLight} />
              ) : (
                <Camera size={12} color={colors.ivoryLight} strokeWidth={1.7} />
              )}
            </View>
          </Pressable>

          <View style={styles.statsRow}>
            <StatButton
              value={watches.length}
              label="Relógios"
              onPress={() => navigation.navigate('CollectionTab')}
            />
            <StatButton
              value={friends.length}
              label="Amigos"
              onPress={() => navigation.navigate('CommunityTab')}
            />
            <StatButton
              value={isPublic ? 'Sim' : 'Não'}
              label="Público"
            />
          </View>
        </View>

        <View style={styles.bioBlock}>
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.bioLine}>
            {premiumEnabled
              ? `${hasPaidSubscription ? (isTrial ? 'Premium · Teste' : 'Membro Premium') : 'Plano gratuito'}  ·  `
              : ''}
            {isPublic ? 'Perfil público' : 'Perfil privado'}
          </Text>
          {user?.email ? (
            <Text style={styles.bioMuted} numberOfLines={1}>
              {user.email}
            </Text>
          ) : null}
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => {
              if (isEditing) {
                cancelEditing();
                return;
              }
              if (requirePremium('editar o perfil')) setIsEditing(true);
            }}
          >
            <Text style={styles.actionBtnText}>{isEditing ? 'Cancelar' : 'Editar perfil'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('CollectionTab')}
          >
            <Text style={styles.actionBtnText}>Coleção</Text>
          </TouchableOpacity>
          {premiumEnabled ? (
            <TouchableOpacity
              style={styles.actionIcon}
              onPress={() => navigation.navigate('Paywall')}
            >
              <Crown size={16} color={colors.gold} strokeWidth={1.6} />
            </TouchableOpacity>
          ) : null}
        </View>

        {isEditing ? (
          <View style={styles.editCard}>
            <TextField
              label="Apelido"
              hint="Como você quer ser chamado na comunidade."
              placeholder="Seu apelido"
              value={nickname}
              onChangeText={setNickname}
            />
            <TextField
              label="Username"
              placeholder="seu.username"
              value={username}
              onChangeText={(text) => setUsername(text.toLowerCase())}
              autoCapitalize="none"
            />

            <Text style={styles.fieldLabel}>Sexo</Text>
            <View style={styles.genderRow}>
              {GENDER_OPTIONS.map((option) => {
                const active = gender === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => setGender(option.value)}
                    style={[styles.genderChip, active && styles.genderChipOn]}
                  >
                    <Text style={[styles.genderText, active && styles.genderTextOn]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>Perfil público</Text>
                <Text style={styles.switchHint}>
                  Visível na Comunidade para outros colecionadores.
                </Text>
              </View>
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: colors.ivory, true: colors.goldDark }}
                thumbColor={isPublic ? colors.gold : colors.placeholder}
                ios_backgroundColor={colors.ivory}
              />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.highlights}>
              {friendsLoading ? (
                <ActivityIndicator color={colors.gold} style={{ marginLeft: 16 }} />
              ) : friends.length === 0 ? (
                <TouchableOpacity
                  style={styles.highlightItem}
                  onPress={() => navigation.navigate('CommunityTab')}
                >
                  <View style={styles.addHighlight}>
                    <Users size={18} color={colors.gold} strokeWidth={1.6} />
                  </View>
                  <Text style={styles.highlightName} numberOfLines={1}>
                    Amigos
                  </Text>
                </TouchableOpacity>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.highlightsContent}
                >
                  {friends.map((friend) => (
                    <TouchableOpacity
                      key={friend.id}
                      style={styles.highlightItem}
                      onPress={() =>
                        navigation.navigate('PublicProfile', { userId: friend.id })
                      }
                    >
                      <UserAvatar
                        avatarUrl={friend.avatar_url}
                        gender={friend.gender}
                        size={64}
                      />
                      <Text style={styles.highlightName} numberOfLines={1}>
                        {friend.nickname || friend.username || 'Amigo'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            <View style={styles.gridTab}>
              <LayoutGrid size={16} color={colors.primary} strokeWidth={1.7} />
            </View>

            {watches.length === 0 ? (
              <View style={styles.emptyGrid}>
                <Watch size={28} color={colors.gold} strokeWidth={1.4} />
                <Text style={styles.emptyTitle}>Nenhum relógio ainda</Text>
                <Text style={styles.emptyText}>
                  Adicione a primeira peça para montar a sua vitrine.
                </Text>
                <Button
                  label="Adicionar relógio"
                  onPress={() => navigation.navigate('CollectionTab', { openAdd: true })}
                  style={{ marginTop: 18, minWidth: 200 }}
                />
              </View>
            ) : (
              <View style={styles.grid}>
                {watches.map((watch) => (
                  <Pressable
                    key={watch.id}
                    onPress={() => setSelectedWatch(watch)}
                    style={{ width: cellSize, height: cellSize, padding: gridGap }}
                  >
                    {watch.image_url ? (
                      <Image source={{ uri: watch.image_url }} style={styles.gridImage} />
                    ) : (
                      <View style={styles.gridPlaceholder}>
                        <Watch size={18} color={colors.textMuted} strokeWidth={1.5} />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}

        <View style={styles.footer}>
          {premiumEnabled ? (
            <TouchableOpacity style={styles.footerRow} onPress={() => navigation.navigate('Paywall')}>
              <Crown size={16} color={colors.gold} strokeWidth={1.6} />
              <Text style={styles.footerLabel}>
                {hasPaidSubscription ? 'Assinatura Premium' : 'Assinar Premium'}
              </Text>
              <Text style={styles.footerMeta} numberOfLines={1}>
                {hasPaidSubscription && expiresAt
                  ? `até ${new Date(expiresAt).toLocaleDateString('pt-BR')}`
                  : '7 dias grátis'}
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.footerRow} onPress={() => navigation.navigate('Manuals')}>
            <FileText size={16} color={colors.primary} strokeWidth={1.6} />
            <Text style={styles.footerLabel}>Manuais digitais</Text>
          </TouchableOpacity>
          <View style={styles.footerRow}>
            <Mail size={16} color={colors.textMuted} strokeWidth={1.6} />
            <Text style={styles.footerLabel}>E-mail</Text>
            <Text style={styles.footerMeta} numberOfLines={1}>
              {user?.email ?? '—'}
            </Text>
          </View>
          <TouchableOpacity style={styles.footerRow} onPress={() => navigation.navigate('Legal')}>
            <Shield size={16} color={colors.primary} strokeWidth={1.6} />
            <Text style={styles.footerLabel}>Privacidade</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.footerRow} onPress={handleLogout} disabled={loggingOut}>
            {loggingOut ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <LogOut size={16} color={colors.danger} strokeWidth={1.6} />
            )}
            <Text style={[styles.footerLabel, { color: colors.danger }]}>Sair da conta</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {isEditing && hasChanges ? (
        <View style={[styles.saveBar, { bottom: saveBarBottom }]}>
          <Button label="Salvar" onPress={handleSaveProfile} loading={isSaving} />
        </View>
      ) : null}

      <WatchDetailModal
        watch={selectedWatch}
        visible={!!selectedWatch}
        onClose={() => setSelectedWatch(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  usernameTitle: {
    ...typography.sectionTitle,
    color: colors.text,
    flex: 1,
    letterSpacing: 0.4,
    textTransform: 'none',
  },
  identityRow: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    marginRight: 18,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
    minWidth: 64,
  },
  statValue: {
    ...typography.bodyMedium,
    fontFamily: typography.bodyMedium.fontFamily,
    color: colors.text,
    fontSize: 18,
    lineHeight: 22,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  bioBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  displayName: {
    ...typography.bodyMedium,
    color: colors.text,
    fontSize: 14,
  },
  bioLine: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 3,
  },
  bioMuted: {
    ...typography.caption,
    color: colors.placeholder,
    marginTop: 2,
  },
  actionsRow: {
    paddingHorizontal: 16,
    paddingTop: 14,
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    height: 34,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ivory,
  },
  actionBtnText: {
    ...typography.caption,
    color: colors.text,
    fontFamily: typography.bodyMedium.fontFamily,
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ivory,
  },
  highlights: {
    paddingTop: 18,
    minHeight: 96,
    justifyContent: 'center',
  },
  highlightsContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  highlightItem: {
    width: 72,
    alignItems: 'center',
  },
  addHighlight: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ivoryLight,
  },
  highlightName: {
    ...typography.caption,
    color: colors.text,
    marginTop: 6,
    fontSize: 11,
    width: '100%',
    textAlign: 'center',
  },
  gridTab: {
    marginTop: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridImage: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.ivory,
  },
  gridPlaceholder: {
    flex: 1,
    backgroundColor: colors.ivory,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyGrid: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  emptyTitle: {
    ...typography.bodyMedium,
    color: colors.text,
    marginTop: 14,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
  },
  editCard: {
    marginHorizontal: 16,
    marginTop: 20,
    paddingTop: 8,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: 8,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  genderChip: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
    alignItems: 'center',
  },
  genderChipOn: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(168,139,74,0.08)',
  },
  genderText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  genderTextOn: {
    color: colors.goldDark,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  switchTitle: {
    ...typography.bodyMedium,
    color: colors.text,
  },
  switchHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
  },
  footer: {
    marginTop: 24,
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  footerLabel: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  footerMeta: {
    ...typography.caption,
    color: colors.textMuted,
    maxWidth: '46%',
    textAlign: 'right',
  },
  saveBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 50,
  },
});
