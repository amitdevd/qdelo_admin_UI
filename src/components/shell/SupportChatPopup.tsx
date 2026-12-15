import React, { useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, font, gradients, radius, shadow } from '@/theme';
import { Avatar } from '@/components/ui';
import { PopIn, usePressScale } from '@/components/ui/motion';

type Msg = { id: number; from: 'them' | 'me'; text: string; at: string };

const CHATS = [
  { name: 'Rahul Verma', role: 'Customer', unread: 2 },
  { name: 'Spice Hub', role: 'Restaurant', unread: 1 },
  { name: 'Aman (Driver)', role: 'Delivery boy', unread: 0 },
];

const SEED: Msg[] = [
  { id: 1, from: 'them', text: 'Hi, my order #QD10293 is delayed by 40 minutes. Can you check?', at: '11:42' },
  { id: 2, from: 'me', text: 'Sorry about that, Rahul. Checking with the restaurant and the delivery partner now.', at: '11:43' },
  { id: 3, from: 'them', text: 'Thanks. Please share an update.', at: '11:44' },
];

const now = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Floating support chat pop-up shown on the dashboard (wireframe page 6). Full chat module ships in M10. */
export function SupportChatPopup() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>(SEED);
  const [text, setText] = useState('');
  const scroll = useRef<any>(null);
  const press = usePressScale(0.93);

  const send = () => {
    const t = text.trim();
    if (!t) return;
    setMsgs((m) => [...m, { id: Date.now(), from: 'me', text: t, at: now() }]);
    setText('');
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  };

  return (
    <View style={s.anchor} pointerEvents="box-none">
      {open && (
        <PopIn from={0.85} style={[s.panel, shadow.card as object]}>
          <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.head}>
            <Ionicons name="chatbubbles" size={18} color="#fff" />
            <Text style={s.headText}>Support chat</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel="Close support chat">
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </LinearGradient>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, padding: 10 }} style={{ flexGrow: 0, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            {CHATS.map((c, i) => (
              <Pressable key={c.name} onPress={() => setActive(i)} style={[s.chip, i === active && { backgroundColor: colors.brandSoft, borderColor: colors.brand }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: i === active ? colors.brandDeep : colors.text }}>{c.name}</Text>
                {c.unread > 0 && <View style={s.dot} />}
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
            <Avatar name={CHATS[active].name} size={30} />
            <View>
              <Text style={{ fontWeight: '700', color: colors.text, fontSize: 13 }}>{CHATS[active].name}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>{CHATS[active].role} · online</Text>
            </View>
          </View>
          <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 12, gap: 8 }}>
            {msgs.map((m) => (
              <View key={m.id} style={[s.bubble, m.from === 'me' ? s.me : s.them]}>
                <Text style={{ color: m.from === 'me' ? '#fff' : colors.text, fontSize: 13, lineHeight: 18 }}>{m.text}</Text>
                <Text style={{ color: m.from === 'me' ? 'rgba(255,255,255,0.75)' : colors.textSubtle, fontSize: 10, marginTop: 4, alignSelf: 'flex-end' }}>{m.at}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={s.composer}>
            <TextInput value={text} onChangeText={setText} onSubmitEditing={send} placeholder="Type a message…" placeholderTextColor={colors.textSubtle} style={s.input} />
            <Pressable onPress={send} style={s.send} accessibilityLabel="Send message">
              <Ionicons name="send" size={16} color="#fff" />
            </Pressable>
          </View>
        </PopIn>
      )}
      <Pressable onPress={() => setOpen((o) => !o)} onPressIn={press.onPressIn} onPressOut={press.onPressOut} style={[s.fab, shadow.glow as object]} accessibilityLabel="Open support chat">
        <Animated.View style={press.style}>
        <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.fabInner}>
          <Ionicons name={open ? 'close' : 'chatbubble-ellipses'} size={22} color="#fff" />
          {!open && <Text style={{ color: '#fff', fontWeight: '700' }}>Support chat</Text>}
        </LinearGradient>
        </Animated.View>
        {!open && (
          <View style={s.badge}>
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>3</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  anchor: { position: 'absolute', right: 20, bottom: 20, alignItems: 'flex-end', gap: 12 },
  panel: { width: 340, height: 460, maxWidth: '92%', backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, height: 50 },
  headText: { flex: 1, color: '#fff', fontWeight: '800', fontSize: 15, fontFamily: font.family },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 30, borderRadius: 15, borderWidth: 1, borderColor: colors.border },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  bubble: { maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  me: { alignSelf: 'flex-end', backgroundColor: colors.brand, borderBottomRightRadius: 4 },
  them: { alignSelf: 'flex-start', backgroundColor: '#EEF3F1', borderBottomLeftRadius: 4 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, height: 38, borderRadius: 19, paddingHorizontal: 14, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, fontSize: 13, color: colors.text, outlineStyle: 'none' } as any,
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  fab: { borderRadius: 28 },
  fabInner: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 18, borderRadius: 26 },
  badge: { position: 'absolute', top: -4, right: -2, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
});
