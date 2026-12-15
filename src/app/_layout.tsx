import React from 'react';
import { View } from 'react-native';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/context/auth';
import { StoreProvider } from '@/context/store';
import { FleetProvider } from '@/context/fleet';
import { CatalogProvider } from '@/context/catalog';
import { OrdersProvider } from '@/context/orders';
import { MarketingProvider } from '@/context/marketing';
import { SupportProvider } from '@/context/support';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StoreProvider>
          <FleetProvider>
            <CatalogProvider>
              <OrdersProvider>
                <MarketingProvider>
                  <SupportProvider>
                    <StatusBar style="dark" />
                    <View style={{ flex: 1, backgroundColor: colors.bg }}>
                      <Slot />
                    </View>
                  </SupportProvider>
                </MarketingProvider>
              </OrdersProvider>
            </CatalogProvider>
          </FleetProvider>
        </StoreProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
