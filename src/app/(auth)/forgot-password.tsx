import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AuthCard, FieldError } from '@/components/shell/AuthCard';
import { Button, Input } from '@/components/ui';
import { isEmail } from '@/utils/validate';

/** Wireframe page 2 — Enter email address → Next. */
export default function ForgotPassword() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);

  const next = () => {
    if (!isEmail(email)) return setError('Enter a valid email address');
    setError(null);
    // Replace with the "send OTP" API call.
    router.push({ pathname: '/verify-otp', params: { email: email.trim() } });
  };

  return (
    <AuthCard title="Forgot password" subtitle="Enter the email address linked to your admin account. We'll send a 6-digit OTP." onBack={() => router.back()} icon="key-outline">
      <Input label="Email address" icon="mail-outline" placeholder="Enter email address" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} onSubmitEditing={next} />
      <FieldError>{error}</FieldError>
      <Button title="Next" size="lg" full onPress={next} />
    </AuthCard>
  );
}
