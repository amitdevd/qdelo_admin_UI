import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AuthCard, FieldError, TextLink } from '@/components/shell/AuthCard';
import { Button, OtpInput } from '@/components/ui';
import { colors } from '@/theme';
import { maskEmail } from '@/utils/validate';

const WAIT = 90;

/** Wireframe page 3 — 6-digit OTP sent to registered mail id, 90 sec timer, Resend OTP, Verify. */
export default function VerifyOtp() {
  const router = useRouter();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [secs, setSecs] = useState(WAIT);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setSecs((x) => (x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const verify = () => {
    if (otp.length !== 6) return setError('Enter all 6 digits of the OTP');
    setError(null);
    // Replace with the "verify OTP" API call.
    router.push({ pathname: '/set-password', params: { email } });
  };

  return (
    <AuthCard
      title="Enter OTP"
      subtitle={`6 digit OTP has been sent to your registered mail id${email ? ` ${maskEmail(email)}` : ''}.`}
      onBack={() => router.back()}
      icon="shield-checkmark-outline"
    >
      <OtpInput onChange={setOtp} />
      <FieldError>{error}</FieldError>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: colors.textMuted }}>{secs > 0 ? `In ${secs} sec` : resent ? 'OTP sent again' : "Didn't receive it?"}</Text>
        <TextLink
          label="Resend OTP"
          disabled={secs > 0}
          onPress={() => {
            setSecs(WAIT);
            setResent(true);
          }}
        />
      </View>
      <Button title="Verify" size="lg" full onPress={verify} />
    </AuthCard>
  );
}
