import './global.css';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './src/contexts/AuthContext';
import { WishlistProvider } from './src/contexts/WishlistContext';
import { ChatUnreadProvider } from './src/contexts/ChatUnreadContext';
import { NotificationsProvider } from './src/contexts/NotificationsContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAppFonts } from './src/hooks/useAppFonts';
import { navigationRef } from './src/lib/navigationRef';
import { PushNotificationsBootstrap } from './src/components/PushNotificationsBootstrap';
import { SubscriptionProvider } from './src/contexts/SubscriptionContext';
import { Loader } from './src/components/ui/Loader';
import { colors } from './src/theme';

const queryClient = new QueryClient();

const linking = {
  prefixes: [Linking.createURL('/'), 'app-relogio://'],
  config: {
    screens: {
      UpdatePassword: 'update-password',
    },
  },
};

export default function App() {
  const { loaded: fontsLoaded } = useAppFonts();

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <Loader />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SubscriptionProvider>
            <WishlistProvider>
              <NotificationsProvider>
                <ChatUnreadProvider>
                  <View style={styles.container}>
                    <StatusBar style="dark" />
                    <NavigationContainer ref={navigationRef} linking={linking}>
                      <PushNotificationsBootstrap />
                      <RootNavigator />
                    </NavigationContainer>
                  </View>
                </ChatUnreadProvider>
              </NotificationsProvider>
            </WishlistProvider>
          </SubscriptionProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
