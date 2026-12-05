import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import Purchases, {
  LOG_LEVEL,
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';
import { useAuth } from './AuthContext';
import { openPaywall } from '../lib/navigationRef';
import { PREMIUM_ENABLED } from '../constants/features';

const ENTITLEMENT_ID = 'premium';

type SubscriptionContextValue = {
  isLoading: boolean;
  /** Pode usar os recursos premium (sempre true enquanto PREMIUM_ENABLED = false). */
  isPremium: boolean;
  /** true quando a assinatura existe no app (paywall, preço, renovação). */
  premiumEnabled: boolean;
  /** true só para quem tem uma assinatura paga ativa. */
  hasPaidSubscription: boolean;
  isTrial: boolean;
  expiresAt: string | null;
  offering: PurchasesOffering | null;
  customerInfo: CustomerInfo | null;
  purchaseAnnual: () => Promise<void>;
  restorePurchases: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  requirePremium: (feature?: string) => boolean;
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

function getApiKey() {
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
  }
  if (Platform.OS === 'android') {
    return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;
  }
  return undefined;
}

function getEntitlement(customerInfo: CustomerInfo | null) {
  return customerInfo?.entitlements.active[ENTITLEMENT_ID] ?? null;
}

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const configuredRef = useRef(false);
  const loggedUserRef = useRef<string | null>(null);

  const refreshSubscription = useCallback(async () => {
    if (!configuredRef.current) return;
    const [info, offerings] = await Promise.all([
      Purchases.getCustomerInfo(),
      Purchases.getOfferings(),
    ]);
    setCustomerInfo(info);
    setOffering(offerings.current);
  }, []);

  useEffect(() => {
    let active = true;
    let listenerAdded = false;

    const listener = (info: CustomerInfo) => {
      if (active) setCustomerInfo(info);
    };

    async function configure() {
      const apiKey = getApiKey();
      if (!PREMIUM_ENABLED || !user?.id || !apiKey || Platform.OS === 'web') {
        if (active) {
          setCustomerInfo(null);
          setOffering(null);
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      try {
        if (!configuredRef.current) {
          if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
          Purchases.configure({ apiKey, appUserID: user.id });
          configuredRef.current = true;
          loggedUserRef.current = user.id;
        } else if (loggedUserRef.current !== user.id) {
          const result = await Purchases.logIn(user.id);
          loggedUserRef.current = user.id;
          setCustomerInfo(result.customerInfo);
        }

        if (!active) return;
        Purchases.addCustomerInfoUpdateListener(listener);
        listenerAdded = true;
        const [info, offerings] = await Promise.all([
          Purchases.getCustomerInfo(),
          Purchases.getOfferings(),
        ]);
        if (active) {
          setCustomerInfo(info);
          setOffering(offerings.current);
        }
      } catch (error) {
        console.warn('[subscriptions] bootstrap error:', error);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void configure();
    return () => {
      active = false;
      if (listenerAdded) {
        Purchases.removeCustomerInfoUpdateListener(listener);
      }
    };
  }, [user?.id]);

  useEffect(() => {
    if (user || !configuredRef.current || !loggedUserRef.current) return;
    loggedUserRef.current = null;
    setCustomerInfo(null);
    setOffering(null);
    void Purchases.logOut().catch((error) => {
      console.warn('[subscriptions] logout error:', error);
    });
  }, [user]);

  const annualPackage = useMemo<PurchasesPackage | null>(() => {
    if (!offering) return null;
    return (
      offering.annual ??
      offering.availablePackages.find((item) =>
        item.product.identifier.toLowerCase().includes('annual'),
      ) ??
      offering.availablePackages[0] ??
      null
    );
  }, [offering]);

  const purchaseAnnual = useCallback(async () => {
    if (!annualPackage) {
      throw new Error('O plano anual ainda não está disponível nesta loja.');
    }
    const result = await Purchases.purchasePackage(annualPackage);
    setCustomerInfo(result.customerInfo);
  }, [annualPackage]);

  const restorePurchases = useCallback(async () => {
    if (!configuredRef.current) {
      throw new Error('Compras indisponíveis neste dispositivo.');
    }
    setCustomerInfo(await Purchases.restorePurchases());
  }, []);

  const entitlement = getEntitlement(customerInfo);
  const hasPaidSubscription = PREMIUM_ENABLED && !!entitlement;
  const isPremium = !PREMIUM_ENABLED || hasPaidSubscription;
  const isTrial = hasPaidSubscription && entitlement?.periodType === 'TRIAL';
  const expiresAt = entitlement?.expirationDate ?? null;

  const requirePremium = useCallback(
    (feature?: string) => {
      if (isPremium) return true;
      openPaywall(feature);
      return false;
    },
    [isPremium],
  );

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      isLoading,
      isPremium,
      premiumEnabled: PREMIUM_ENABLED,
      hasPaidSubscription,
      isTrial,
      expiresAt,
      offering,
      customerInfo,
      purchaseAnnual,
      restorePurchases,
      refreshSubscription,
      requirePremium,
    }),
    [
      customerInfo,
      expiresAt,
      hasPaidSubscription,
      isLoading,
      isPremium,
      isTrial,
      offering,
      purchaseAnnual,
      refreshSubscription,
      requirePremium,
      restorePurchases,
    ],
  );

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const value = useContext(SubscriptionContext);
  if (!value) {
    throw new Error('useSubscription must be used within SubscriptionProvider');
  }
  return value;
}
