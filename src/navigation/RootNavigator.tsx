import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { TabShell } from '../components/TabShell';
import { FloatingTabBar } from '../components/FloatingTabBar';
import { TabBarScrollProvider } from '../contexts/TabBarScrollContext';
import { Loader } from '../components/ui/Loader';
import { colors } from '../theme';
import { HomeScreen } from '../screens/HomeScreen';
import { MyCollectionScreen } from '../screens/MyCollectionScreen';
import { WishlistScreen } from '../screens/WishlistScreen';
import { CommunityScreen } from '../screens/CommunityScreen';
import { EventsScreen } from '../screens/EventsScreen';
import { CouponsScreen } from '../screens/CouponsScreen';
import { InsightsScreen } from '../screens/InsightsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { PublicProfileScreen } from '../screens/PublicProfileScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { ManualsScreen } from '../screens/ManualsScreen';
import { UpdatePasswordScreen } from '../screens/UpdatePasswordScreen';
import { AuthNavigator } from './AuthNavigator';
import { FeedScreen } from '../screens/FeedScreen';
import { FeedPostDetailScreen } from '../screens/FeedPostDetailScreen';
import { PaywallScreen } from '../screens/PaywallScreen';
import { LegalScreen } from '../screens/LegalScreen';

const Tab = createBottomTabNavigator();
const MainStack = createNativeStackNavigator();
const RootStack = createNativeStackNavigator();

const hiddenTabOptions = {
  tabBarButton: () => null,
};

function BottomTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        lazy: false,
        freezeOnBlur: false,
        animation: 'fade',
        transitionSpec: {
          animation: 'timing',
          config: {
            duration: 220,
          },
        },
        sceneStyle: {
          backgroundColor: colors.bg,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 0,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} />
      <Tab.Screen name="CollectionTab" component={MyCollectionScreen} />
      <Tab.Screen name="FeedTab" component={FeedScreen} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} />
      <Tab.Screen
        name="WishlistTab"
        component={WishlistScreen}
        options={hiddenTabOptions}
      />
      <Tab.Screen
        name="CommunityTab"
        component={CommunityScreen}
        options={hiddenTabOptions}
      />
      <Tab.Screen
        name="InsightsTab"
        component={InsightsScreen}
        options={hiddenTabOptions}
      />
      <Tab.Screen
        name="EventsTab"
        component={EventsScreen}
        options={hiddenTabOptions}
      />
      <Tab.Screen
        name="CouponsTab"
        component={CouponsScreen}
        options={hiddenTabOptions}
      />
    </Tab.Navigator>
  );
}

function TabsWithHeader() {
  return (
    <TabBarScrollProvider>
      <TabShell>
        <BottomTabNavigator />
      </TabShell>
    </TabBarScrollProvider>
  );
}

function MainNavigator() {
  return (
    <MainStack.Navigator screenOptions={{ headerShown: false }}>
      <MainStack.Screen name="Tabs" component={TabsWithHeader} />
      <MainStack.Screen name="PublicProfile" component={PublicProfileScreen} />
      <MainStack.Screen name="Chat" component={ChatScreen} />
      <MainStack.Screen name="Notifications" component={NotificationsScreen} />
      <MainStack.Screen name="Manuals" component={ManualsScreen} />
      <MainStack.Screen name="FeedPost" component={FeedPostDetailScreen} />
      <MainStack.Screen name="Legal" component={LegalScreen} />
      <MainStack.Screen
        name="Paywall"
        component={PaywallScreen}
        options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
      />
    </MainStack.Navigator>
  );
}

function LoadingScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Loader />
    </View>
  );
}

export function RootNavigator() {
  const { isAuthenticated, isLoading, needsPasswordUpdate } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (needsPasswordUpdate) {
    return (
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        <RootStack.Screen name="UpdatePassword" component={UpdatePasswordScreen} />
      </RootStack.Navigator>
    );
  }

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <RootStack.Screen name="Main" component={MainNavigator} />
      ) : (
        <RootStack.Screen name="Auth" component={AuthNavigator} />
      )}
    </RootStack.Navigator>
  );
}
