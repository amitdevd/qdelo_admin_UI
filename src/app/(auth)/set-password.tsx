import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { AuthCard, FieldError } from '@/components/shell/AuthCard';
import { Button, Input, SuccessModal } from '@/components/ui';
import { passwordProblem } from '@/utils/validate';

/** Wireframe pages 4–5 — Set new password + Confirm → Submit → "Password Changed Successfully". */
export default function SetPassword() {
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ pw?: string | null; confirm?: string | null }>({});
  const [done, setDone] = useState<string | null>(null);

  const submit = () => {
    const e = { pw: passwordProblem(pw), confirm: pw !== confirm ? 'Passwords do not match' : null };
    setErrors(e);
    if (e.pw || e.confirm) return;
    // Replace with the "reset password" API call.
    setDone('Password Changed Successfully');
  };

  return (
    <AuthCard title="Set new password" subtitle="Choose a strong password with letters and numbers." onBack={() => router.back()} icon="lock-open-outline">
      <Input label="Set new password" icon="lock-closed-outline" placeholder="Enter new password" secure value={pw} onChangeText={setPw} />
      <FieldError>{errors.pw}</FieldError>
      <Input label="Confirm new password" icon="lock-closed-outline" placeholder="Re-enter new password" secure value={confirm} onChangeText={setConfirm} onSubmitEditing={submit} />
      <FieldError>{errors.confirm}</FieldError>
      <Button title="Submit" size="lg" full onPress={submit} />
      <SuccessModal
        message={done}
        onClose={() => {
          setDone(null);
          router.replace('/login');
        }}
      />
    </AuthCard>
  );
}
