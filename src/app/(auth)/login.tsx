import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthCard, FieldError, TextLink } from '@/components/shell/AuthCard';
import { Button, Input, Note } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { isEmail } from '@/utils/validate';

/** Wireframe page 1 — Email ID + Password, Forgot password link, Login. */
export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  const submit = () => {
    const e: typeof errors = {};
    if (!isEmail(email)) e.email = 'Enter a valid email ID';
    if (password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    // Replace with the login API call.
    setTimeout(() => {
      signIn(email.trim());
      router.replace('/dashboard');
    }, 500);
  };

  return (
    <AuthCard title="Login" subtitle="Welcome back. Sign in to the AD_UI admin console." icon="log-in-outline">
      <Input label="Email ID" icon="mail-outline" placeholder="Enter email ID" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} onSubmitEditing={submit} />
      <FieldError>{errors.email}</FieldError>
      <Input label="Password" icon="lock-closed-outline" placeholder="Enter password" secure value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      <FieldError>{errors.password}</FieldError>
      <View style={{ alignItems: 'flex-end', marginTop: -6 }}>
        <TextLink label="Forgot password?" onPress={() => router.push({ pathname: '/forgot-password', params: { email } })} />
      </View>
      <Button title="Login" size="lg" full loading={loading} onPress={submit} />
      <Note>Demo build: any valid email and a 6+ character password will sign you in.</Note>
    </AuthCard>
  );
}
