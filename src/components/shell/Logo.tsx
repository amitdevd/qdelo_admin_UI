import React from 'react';
import { Image, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { font } from '@/theme';

const LOGO = require('../../../assets/brand/logo.png');
const LOGO_LIGHT = require('../../../assets/brand/logo-light.png');
const RATIO = 900 / 371;

/** Andy Dev Design logo. `dark` = placed on a dark background (white "Design" text). `mono` = small AD badge. */
export function Logo({ width = 170, dark, mono, size = 40 }: { width?: number; dark?: boolean; mono?: boolean; size?: number }) {
  if (mono) {
    return (
      <LinearGradient colors={['#E8457F', '#D32864', '#9E1B4A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: size * 0.4, fontFamily: font.family, letterSpacing: -0.5 }}>AD</Text>
      </LinearGradient>
    );
  }
  return <Image source={dark ? LOGO_LIGHT : LOGO} style={{ width, height: width / RATIO }} resizeMode="contain" accessibilityLabel="Andy Dev Design" />;
}
