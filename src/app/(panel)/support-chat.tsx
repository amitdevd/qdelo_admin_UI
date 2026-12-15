import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Badge, Page, PageHeader, Row, SearchInput, Tabs } from '@/components/ui';
import { PersonImage } from '@/components/SubAdminBits';
import { FadeIn } from '@/components/ui/motion';
import { useSupport } from '@/context/support';
import { CHAT_TABS, type ChatTab } from '@/data/support';
import { colors, radius } from '@/theme';

const QUICK = ['Checking this for you now.', 'Your refund has been processed.', 'Sorry for the delay, the rider is on the way.', 'Could you share a screenshot?'];
const time = () => { const d = new Date(); const h = d.getHours(); return `${String(((h + 11) % 12) + 1).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };

/** Page 312 — live chat with users, store owners and drivers. */
export default function SupportChat() {
  const { chats } = useSupport();
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const [tab, setTab] = useState<ChatTab>('Users');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const scroll = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);

  const list = chats.list.filter((c) => c.tab === tab && (!q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase())));
  const chat = chats.list.find((c) => c.id === openId) ?? (wide ? list[0] : undefined);
  const unread = (t: ChatTab) => chats.list.filter((c) => c.tab === t).reduce((n, c) => n + c.unread, 0);

  useEffect(() => { if (chat?.unread) chats.update(chat.id, (c) => ({ ...c, unread: 0 })); }, [chat?.id]);
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [chat?.messages.length, typing]);

  const send = (msg: string) => {
    if (!chat || !msg.trim()) return;
    const id = chat.id;
    chats.update(id, (c) => ({ ...c, messages: [...c.messages, { id: `m${Date.now()}`, me: true, text: msg.trim(), at: time() }] }));
    setText('');
    // Demo: the other side answers after a moment.
    setTyping(true);
    setTimeout(() => {
      chats.update(id, (c) => ({ ...c, messages: [...c.messages, { id: `m${Date.now()}r`, me: false, text: 'Okay, thank you!', at: time() }] }));
      setTyping(false);
    }, 1600);
  };

  const listPane = (
    <View style={{ width: wide ? 340 : '100%', borderRightWidth: wide ? 1 : 0, borderRightColor: colors.border, gap: 10, padding: 12 }}>
      <View style={{ flexDirection: 'row' }}><SearchInput value={q} onChange={setQ} placeholder="Search chat" /></View>
      <ScrollView style={{ maxHeight: 540 }} contentContainerStyle={{ gap: 4 }}>
        {list.map((c) => {
          const last = c.messages[c.messages.length - 1];
          const on = chat?.id === c.id;
          return (
            <Pressable key={c.id} onPress={() => setOpenId(c.id)} accessibilityLabel={`Chat with ${c.name}`} style={({ hovered }: any) => ({ flexDirection: 'row', gap: 10, padding: 10, borderRadius: radius.md, backgroundColor: on ? colors.brandSoft : hovered ? '#F6F8F7' : 'transparent' })}>
              <PersonImage name={c.name} size={40} />
              <View style={{ flex: 1, gap: 2 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: c.unread ? '800' : '700', color: colors.text, flexShrink: 1 }} numberOfLines={1}>{c.name}</Text>
                  <Text style={{ fontSize: 11, color: colors.textSubtle }}>{last?.at}</Text>
                </Row>
                <Row style={{ justifyContent: 'space-between' }} gap={6}>
                  <Text style={{ color: c.unread ? colors.text : colors.textMuted, fontSize: 12, flex: 1 }} numberOfLines={1}>{last?.me ? 'You: ' : ''}{last?.text}</Text>
                  {c.unread > 0 && <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{c.unread}</Text></View>}
                </Row>
              </View>
            </Pressable>
          );
        })}
        {!list.length && <Text style={{ color: colors.textMuted, padding: 10 }}>No chats</Text>}
      </ScrollView>
    </View>
  );

  const convo = chat && (
    <View style={{ flex: 1, minHeight: 560 }}>
      <Row gap={10} style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        {!wide && <Pressable onPress={() => setOpenId(null)} accessibilityLabel="Back to chats"><Ionicons name="arrow-back" size={20} color={colors.text} /></Pressable>}
        <PersonImage name={chat.name} size={36} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{chat.name}</Text>
          <Text style={{ color: typing ? colors.brand : colors.textMuted, fontSize: 12 }}>{typing ? 'typing…' : chat.tab.replace(/s$/, '')}</Text>
        </View>
      </Row>
      <ScrollView ref={scroll as any} style={{ height: 400, flexGrow: 0, backgroundColor: '#F7F8F6' }} contentContainerStyle={{ padding: 16, gap: 10 }}>
        {chat.messages.map((m) => (
          <FadeIn key={m.id} duration={200}>
            <View style={{ alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '72%', gap: 3 }}>
              <View style={{ backgroundColor: m.me ? colors.brand : '#fff', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderBottomRightRadius: m.me ? 4 : 14, borderBottomLeftRadius: m.me ? 14 : 4, borderWidth: m.me ? 0 : 1, borderColor: colors.border }}>
                <Text style={{ color: m.me ? '#fff' : colors.text, lineHeight: 19 }}>{m.text}</Text>
              </View>
              <Text style={{ fontSize: 10, color: colors.textSubtle, alignSelf: m.me ? 'flex-end' : 'flex-start' }}>{m.at}</Text>
            </View>
          </FadeIn>
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 12, paddingTop: 10 }}>
        {QUICK.map((qr) => <Pressable key={qr} onPress={() => send(qr)} accessibilityLabel={`Quick reply ${qr}`}><Badge label={qr} tone="neutral" /></Pressable>)}
      </ScrollView>
      <Row gap={8} style={{ padding: 12 }}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={() => send(text)} placeholder="Type here ...." placeholderTextColor={colors.textSubtle} accessibilityLabel="Message"
          style={{ flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 14, color: colors.text, backgroundColor: '#fff', outlineStyle: 'none' as any }} />
        <Pressable onPress={() => send(text)} disabled={!text.trim()} accessibilityLabel="Send message" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: text.trim() ? colors.brand : colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="send" size={18} color="#fff" />
        </Pressable>
      </Row>
    </View>
  );

  return (
    <Page>
      <PageHeader title="Chats" subtitle="Support conversations" />
      <Tabs tabs={CHAT_TABS} value={tab} onChange={(t) => { setTab(t); setOpenId(null); }} />
      <Row gap={12} wrap>{CHAT_TABS.filter((t) => unread(t)).map((t) => <Badge key={t} label={`${t}: ${unread(t)} unread`} tone="brand" />)}</Row>
      <View style={{ flexDirection: 'row', backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
        {(wide || !chat) && listPane}
        {convo ?? (wide ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 400 }}><Text style={{ color: colors.textMuted }}>Pick a chat</Text></View> : null)}
      </View>
    </Page>
  );
}
