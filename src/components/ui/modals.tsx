import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, gradients, radius } from '@/theme';
import { Button, Input, RadioGroup, Row } from './primitives';
import { FadeIn, NATIVE, PopIn, reduceMotion, useLatest, usePresence, webTransition } from './motion';
import { Backdrop, sheetMotion } from './modalMotion';
export { Backdrop, sheetMotion };

export function AppModal({
  visible,
  onClose,
  title,
  children,
  width = 520,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: number;
  footer?: React.ReactNode;
}) {
  const { mounted, t } = usePresence(visible);
  // While closing, keep showing what was there (callers often clear their data on close).
  const shown = useLatest({ title, children, footer }, visible);
  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <Backdrop t={t} />
      <Pressable style={s.overlay} onPress={onClose} disabled={!visible}>
        <Animated.View style={[{ width: '100%', maxWidth: width }, sheetMotion(t)]}>
          <Pressable style={s.sheet}>
            <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.topBar} />
            <View style={s.header}>
              <Text style={s.title}>{shown.title}</Text>
              <CloseButton onPress={onClose} />
            </View>
            <ScrollView style={{ maxHeight: 620 }} contentContainerStyle={{ padding: 20, paddingTop: 4 }}>
              {shown.children}
            </ScrollView>
            {shown.footer && <View style={s.footer}>{shown.footer}</View>}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  const spin = useRef(new Animated.Value(0)).current;
  const hover = (on: boolean) => Animated.spring(spin, { toValue: on ? 1 : 0, friction: 6, tension: 180, useNativeDriver: NATIVE }).start();
  return (
    <Pressable onPress={onPress} onHoverIn={() => hover(true)} onHoverOut={() => hover(false)} hitSlop={10} accessibilityLabel="Close"
      style={({ hovered }: any) => [s.close, hovered && { backgroundColor: colors.dangerSoft }, webTransition()]}>
      {({ hovered }: any) => (
        <Animated.View style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] }) }] }}>
          <Ionicons name="close" size={18} color={hovered ? colors.danger : colors.text} />
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Green-check confirmation used after every successful action in the wireframes. Auto-closes. */
export function SuccessModal({ message, onClose }: { message: string | null; onClose: () => void }) {
  const visible = !!message;
  const { mounted, t } = usePresence(visible);
  const text = useLatest(message, visible);
  const ring = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(1)).current;
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!message) return;
    const tm = setTimeout(() => close.current(), AUTO_CLOSE);
    if (!reduceMotion()) {
      ring.setValue(0);
      bar.setValue(1);
      Animated.parallel([
        Animated.timing(ring, { toValue: 1, duration: 900, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
        Animated.timing(bar, { toValue: 0, duration: AUTO_CLOSE, easing: Easing.linear, useNativeDriver: false }),
      ]).start();
    }
    return () => clearTimeout(tm);
  }, [message]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <Backdrop t={t} />
      <Pressable style={s.overlay} onPress={onClose} disabled={!visible}>
        <Animated.View style={[{ width: '100%', maxWidth: 380 }, sheetMotion(t)]}>
          <View style={[s.sheet, { alignItems: 'center', padding: 32 }]}>
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View pointerEvents="none" style={[s.ring, { opacity: ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.5, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.9] }) }] }]} />
              <PopIn visible={visible} from={0.3}>
                <Animated.View style={{ transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['-35deg', '0deg'] }) }] }}>
                  <LinearGradient colors={gradients.success} style={s.successIcon}>
                    <Ionicons name="checkmark" size={38} color="#fff" />
                  </LinearGradient>
                </Animated.View>
              </PopIn>
            </View>
            <FadeIn delay={120} from={8} trigger={text}>
              <Text style={[s.title, { textAlign: 'center', marginTop: 18 }]}>{text}</Text>
            </FadeIn>
            <View style={s.barTrack}>
              <Animated.View style={[s.bar, { width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}
const AUTO_CLOSE = 1800;

export function ConfirmModal({
  visible,
  title = 'Are you sure?',
  message,
  confirmText = 'Yes',
  onConfirm,
  onClose,
  danger,
}: {
  visible: boolean;
  title?: string;
  message: string;
  confirmText?: string;
  onConfirm: () => void;
  onClose: () => void;
  danger?: boolean;
}) {
  return (
    <AppModal visible={visible} onClose={onClose} title={title} width={420}>
      <Text style={s.body}>{message}</Text>
      <Row style={{ justifyContent: 'flex-end', marginTop: 22 }}>
        <Button title="No" variant="ghost" onPress={onClose} />
        <Button title={confirmText} variant={danger ? 'danger' : 'primary'} onPress={onConfirm} />
      </Row>
    </AppModal>
  );
}

/** Cancel-ride style modal: radio reasons + optional free text. */
export function ReasonModal({
  visible,
  title,
  question,
  reasons,
  freeText,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  title: string;
  question?: string;
  reasons?: string[];
  freeText?: boolean;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}) {
  const [val, setVal] = useState(reasons?.[0] ?? '');
  const [text, setText] = useState('');
  return (
    <AppModal visible={visible} onClose={onClose} title={title} width={460}>
      {!!question && <Text style={[s.body, { marginBottom: 14 }]}>{question}</Text>}
      {reasons && (
        <>
          <Text style={[s.body, { fontWeight: '700', marginBottom: 10 }]}>Select reason for cancellation</Text>
          <RadioGroup options={reasons} value={val} onChange={setVal} />
        </>
      )}
      {freeText && <Input multiline placeholder="Add reason…" value={text} onChangeText={setText} containerStyle={{ marginTop: 12 }} />}
      <Button title="Submit" onPress={() => onSubmit(freeText ? text : val)} style={{ alignSelf: 'center', marginTop: 20 }} />
    </AppModal>
  );
}

/** Send Message / notification composer (title + description). */
export function SendMessageModal({ visible, onClose, onSend, to }: { visible: boolean; onClose: () => void; onSend: () => void; to?: string }) {
  return (
    <AppModal visible={visible} onClose={onClose} title={to ? `Send Message · ${to}` : 'Send Message'}>
      <View style={{ gap: 14 }}>
        <Input label="Notification Title" placeholder="Enter title" />
        <Input label="Notification Description" placeholder="Write your message…" multiline />
        <Button title="Send" icon="paper-plane-outline" onPress={onSend} style={{ alignSelf: 'flex-end' }} />
      </View>
    </AppModal>
  );
}

export const CANCEL_REASONS = ['Customer requested cancellation', 'Store is closed', 'Item out of stock', 'Delivery partner not available'];

const s = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { width: '100%', backgroundColor: '#fff', borderRadius: radius.xl, overflow: 'hidden' },
  topBar: { height: 4 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  title: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text, fontFamily: font.family },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#EEF3F1', alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, padding: 16, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  body: { fontSize: 14, color: colors.text, lineHeight: 21, fontFamily: font.family },
  successIcon: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 76, height: 76, borderRadius: 38, backgroundColor: colors.success },
  barTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: colors.successSoft },
  bar: { height: 3, backgroundColor: colors.success },
});
