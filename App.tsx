// @ts-nocheck
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Modal, StyleSheet, SafeAreaView, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const QS = [
  'Do I have a clear picture of where I want to be in five years?', 'Am I becoming the person I want to be?', 'Would my future self be proud of today?',
  'Am I starting the things I would regret never starting?', 'Am I building something that will matter in ten years?', 'Does my daily routine match my biggest dream?',
  'Do I know exactly what I am working toward?', 'Did I move my main goal forward today?', 'Is my biggest goal still the right one for me?',
  'Do I have a clear plan for the next month?', 'Am I working on what matters most, not just what is easy?', 'Do I know why my goal matters to me?',
  'Am I building habits that will carry me for years?', 'Am I choosing discipline over comfort today?', 'Will small daily effort add up to something big?',
  'Am I keeping the promises I make to myself?', 'Am I learning something that will make me more valuable in five years?',
  'Have I pushed myself outside my comfort zone lately?', 'Do I know what I want my life to look like in ten years?', 'Do I know what I want to be known for?',
  'Will the choices I make today matter in ten years?', 'Am I taking care of my health for the long run?',
];
const YES = ['Good. Keep that energy.', 'That is the lock-in mindset.', 'Your future self noticed.', 'Stay with it.', 'Respect. Keep going.', 'Now back it up with action.'];
const NO = ['Be honest. What would locking in look like right now?', 'Okay. What is one small fix?', 'Is that who you want to be today?', 'Your reset starts now.', 'Name one thing you will do instead.', 'A small step now beats a big plan later.'];
const KEY = 'lockin-v1';
const DEF = { name: '', goals: [], main: '', log: [], times: [{ h: 21, m: 0 }], nudge: 0, custom: [] };
const C = { bg: '#0B0A2A', card: '#17153F', ink: '#F3F1FF', mute: '#A7A4C9', a: '#6C4DFF', b: '#E4388A' };

const dk = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const fmt = (h, m) => `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function streak(log) {
  const s = new Set(log); let n = 0; const d = new Date();
  if (!s.has(dk(d))) d.setDate(d.getDate() - 1);
  while (s.has(dk(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});
const T = Notifications.SchedulableTriggerInputTypes;

// Schedules everything on the phone itself, so it works when the app is closed.
async function reschedule(d, qs, timerEnd) {
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const t of d.times.slice(0, 10)) {
    const q = pick(qs);
    await Notifications.scheduleNotificationAsync({ content: { title: 'Daily check-in', body: q, data: { q } }, trigger: { type: T.DAILY, hour: t.h, minute: t.m } });
  }
  if (d.nudge > 0) {
    const count = Math.min(50, Math.floor(1440 / d.nudge));
    for (let i = 1; i <= count; i++) {
      const secs = i * d.nudge * 60, hr = new Date(Date.now() + secs * 1000).getHours();
      if (hr < 7 || hr >= 22) continue; // quiet hours: no nudges from 10 PM to 7 AM
      const q = pick(qs);
      await Notifications.scheduleNotificationAsync({ content: { title: 'Lock in', body: q, data: { q } }, trigger: { type: T.TIME_INTERVAL, seconds: secs } });
    }
  }
  if (timerEnd > Date.now()) {
    const q = pick(qs);
    await Notifications.scheduleNotificationAsync({ content: { title: 'Time is up', body: q, data: { q } }, trigger: { type: T.TIME_INTERVAL, seconds: Math.ceil((timerEnd - Date.now()) / 1000) } });
  }
}

function Gate({ qs, goal, onDone }) {
  const [i, setI] = useState(0), [msg, setMsg] = useState(''), [wait, setWait] = useState(3);
  const done = i >= qs.length;
  useEffect(() => {
    if (!done) return;
    const t = setInterval(() => setWait((w) => (w <= 1 ? (clearInterval(t), 0) : w - 1)), 1000);
    return () => clearInterval(t);
  }, [done]);
  const answer = (yes) => { setMsg(pick(yes ? YES : NO)); setTimeout(() => { setMsg(''); setI((x) => x + 1); }, 3000); };
  return (
    <Modal animationType="fade" visible>
      <SafeAreaView style={[s.fill, { backgroundColor: '#2A1FD0', padding: 24, justifyContent: 'center' }]}>
        <Text style={s.mute2}>{done ? 'Done' : `Question ${i + 1} of ${qs.length}`}</Text>
        <Text style={s.gateQ}>{done ? 'Lock in for the future.' : qs[i]}</Text>
        {!!goal && <Text style={s.mute2}>Your goal: {goal}</Text>}
        {!done && (
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 28 }}>
            <Pressable disabled={!!msg} style={[s.big, { backgroundColor: '#fff' }]} onPress={() => answer(true)}><Text style={[s.bigT, { color: '#2A1FD0' }]}>Yes</Text></Pressable>
            <Pressable disabled={!!msg} style={[s.big, { backgroundColor: 'rgba(255,255,255,.18)' }]} onPress={() => answer(false)}><Text style={s.bigT}>No</Text></Pressable>
          </View>
        )}
        <Text style={[s.mute2, { marginTop: 16, fontWeight: '700', color: '#FFE1B8' }]}>{done ? 'Take a breath for 3 seconds. Then go.' : msg}</Text>
        {done && (
          <Pressable disabled={wait > 0} style={[s.big, { backgroundColor: '#fff', opacity: wait > 0 ? 0.5 : 1, marginTop: 20 }]} onPress={onDone}>
            <Text style={[s.bigT, { color: '#2A1FD0' }]}>{wait > 0 ? `Wait ${wait}s` : 'Back to it'}</Text>
          </Pressable>
        )}
      </SafeAreaView>
    </Modal>
  );
}

export default function App() {
  const [d, setD] = useState(DEF), [ready, setReady] = useState(false), [tab, setTab] = useState('today');
  const [gate, setGate] = useState(null), [end, setEnd] = useState(0), [now, setNow] = useState(Date.now());
  const [sel, setSel] = useState(''), [gIn, setGIn] = useState(''), [sIn, setSIn] = useState(''), [cIn, setCIn] = useState('');
  const [nh, setNh] = useState(9), [nm, setNm] = useState(0), [nap, setNap] = useState('PM'), [perm, setPerm] = useState(false);
  const qs = [...QS, ...d.custom], endRef = useRef(0), upd = (p) => setD((x) => ({ ...x, ...p }));
  endRef.current = end;

  useEffect(() => { AsyncStorage.getItem(KEY).then((r) => { if (r) setD({ ...DEF, ...JSON.parse(r) }); setReady(true); }); Notifications.getPermissionsAsync().then((p) => setPerm(p.granted)); }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify(d)); }, [d, ready]);
  useEffect(() => {
    if (!ready) return;
    reschedule(d, qs, endRef.current);
    const sub = AppState.addEventListener('change', (x) => { if (x === 'active') reschedule(d, qs, endRef.current); });
    return () => sub.remove();
  }, [ready, perm, JSON.stringify(d.times), d.nudge, d.custom.length]);
  const openGate = (first) => setGate([...(first ? [first] : []), ...qs.filter((x) => x !== first).sort(() => Math.random() - 0.5)].slice(0, 3));
  useEffect(() => { const s2 = Notifications.addNotificationResponseReceivedListener((r) => openGate(r.notification.request.content.data?.q)); return () => s2.remove(); }, [d.custom.length]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  useEffect(() => { if (end && now >= end) { setEnd(0); openGate(pick(qs)); } }, [now]);

  const mainGoal = d.goals.find((g) => g.id === d.main) || d.goals[0];
  const left = Math.max(0, Math.round((end - now) / 1000)), today = d.log.filter((x) => x === dk()).length;
  const greet = (() => { const h = new Date().getHours(); return (h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (d.name ? ', ' + d.name : '') + '.'; })();
  const startTimer = async (sec) => {
    const e = Date.now() + sec * 1000; setEnd(e); endRef.current = e;
    if (perm) await reschedule(d, qs, e);
  };
  const setGoal = (id, p) => upd({ goals: d.goals.map((g) => (g.id === id ? { ...g, ...p } : g)) });
  const Btn = ({ t, onPress, style }) => <Pressable onPress={onPress} style={[s.btn, style]}><Text style={s.btnT}>{t}</Text></Pressable>;

  if (!ready) return <View style={s.fill} />;
  return (
    <SafeAreaView style={s.fill}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 110 }}>
        {tab === 'today' && (<>
          <Text style={s.h1}>{greet}</Text>
          <View style={[s.card, { backgroundColor: C.a }]}>
            <Text style={s.h2}>Scroll timer</Text>
            <Text style={s.mute2}>Start a timer, put your phone down and stop scrolling. When time is up you answer 3 questions.</Text>
            <Text style={s.clock}>{end ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '--:--'}</Text>
            <View style={s.row}>{[[10, '10 min'], [20, '20 min'], [30, '30 min'], [60, '1 hr']].map(([m, l]) => <Btn key={m} t={l} onPress={() => startTimer(m * 60)} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,.2)' }} />)}</View>
            <Btn t="Test lock-in now" onPress={() => openGate(pick(qs))} style={{ marginTop: 10, backgroundColor: 'rgba(255,255,255,.2)' }} />
            {!!end && <Btn t="Cancel timer" onPress={() => setEnd(0)} style={{ marginTop: 10, backgroundColor: 'rgba(255,255,255,.2)' }} />}
          </View>
          <View style={s.row}>{[[streak(d.log), 'Day streak', 'Days in a row you locked in'], [today, 'Today', 'Lock-ins finished today'], [d.log.length, 'All time', 'Total lock-ins']].map(([n, t, sub]) => (
            <View key={t} style={[s.card, { flex: 1, marginTop: 12, alignItems: 'center' }]}><Text style={s.big2}>{n}</Text><Text style={s.bold}>{t}</Text><Text style={[s.mute, { textAlign: 'center', fontSize: 11 }]}>{sub}</Text></View>
          ))}</View>
          <View style={s.card}>
            <Text style={s.mute}>Main goal</Text>
            <Text style={s.h2}>{mainGoal ? mainGoal.title : 'Add a goal in the Goals tab'}</Text>
            {!!mainGoal && <Text style={s.mute}>{mainGoal.done ? 'Finished!' : 'Next step: ' + (mainGoal.steps.find((x) => !x.done)?.t || 'none yet')}</Text>}
          </View>
        </>)}

        {tab === 'goals' && (<>
          <Text style={s.h1}>Goals</Text>
          {d.goals.map((g) => (
            <View key={g.id} style={[s.card, g.id === sel && { borderColor: C.a, borderWidth: 2 }]}>
              <Pressable onPress={() => setSel(g.id === sel ? '' : g.id)}>
                <Text style={[s.h2, g.done && { textDecorationLine: 'line-through' }]}>{g.id === d.main ? '⭐ ' : ''}{g.title}</Text>
                <Text style={s.mute}>{g.done ? 'Finished' : `${g.steps.filter((x) => x.done).length} of ${g.steps.length} steps`}</Text>
              </Pressable>
              {g.id === sel && (<View style={{ marginTop: 10 }}>
                {g.steps.map((st, i) => (
                  <Pressable key={i} onPress={() => setGoal(g.id, { steps: g.steps.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}>
                    <Text style={[s.ink, { paddingVertical: 8 }, st.done && { textDecorationLine: 'line-through', color: C.mute }]}>{st.done ? '☑ ' : '☐ '}{st.t}</Text>
                  </Pressable>
                ))}
                <TextInput style={s.input} placeholder="Add a step" placeholderTextColor={C.mute} value={sIn} onChangeText={setSIn}
                  onSubmitEditing={() => { if (sIn.trim()) { setGoal(g.id, { steps: [...g.steps, { t: sIn.trim(), done: false }] }); setSIn(''); } }} />
                <View style={[s.row, { marginTop: 10 }]}>
                  <Btn t={g.done ? 'Reopen' : '✓ Finish goal'} onPress={() => setGoal(g.id, { done: !g.done })} style={{ flex: 1 }} />
                  <Btn t="Make main" onPress={() => upd({ main: g.id })} style={{ flex: 1, backgroundColor: C.card }} />
                  <Btn t="Delete" onPress={() => upd({ goals: d.goals.filter((x) => x.id !== g.id) })} style={{ flex: 1, backgroundColor: C.card }} />
                </View>
              </View>)}
            </View>
          ))}
          <View style={s.card}>
            <TextInput style={s.input} placeholder="New goal, for example: Get into my dream college" placeholderTextColor={C.mute} value={gIn} onChangeText={setGIn} />
            <Btn t="Add goal" style={{ marginTop: 10 }} onPress={() => { if (gIn.trim() && d.goals.length < 5) { const id = 'g' + Date.now(); upd({ goals: [...d.goals, { id, title: gIn.trim(), done: false, steps: [] }], main: d.main || id }); setGIn(''); } }} />
            <Text style={[s.mute, { marginTop: 8 }]}>Up to 5 goals at a time.</Text>
          </View>
        </>)}

        {tab === 'settings' && (<>
          <Text style={s.h1}>Settings</Text>
          <View style={s.card}>
            <Text style={s.h2}>Notifications</Text>
            <Text style={s.mute}>{perm ? 'On. Questions arrive even when the app is closed.' : 'Off. Turn them on to get questions as alerts.'}</Text>
            {!perm && <Btn t="Turn on notifications" style={{ marginTop: 10 }} onPress={async () => { const r = await Notifications.requestPermissionsAsync(); setPerm(r.granted); }} />}
          </View>
          <View style={s.card}>
            <Text style={s.h2}>Your name</Text>
            <TextInput style={s.input} placeholder="What should we call you?" placeholderTextColor={C.mute} value={d.name} onChangeText={(v) => upd({ name: v })} />
          </View>
          <View style={s.card}>
            <Text style={s.h2}>Daily check-ins</Text>
            {d.times.map((t, i) => <View key={i} style={[s.row, { justifyContent: 'space-between', marginTop: 8 }]}><Text style={s.ink}>{fmt(t.h, t.m)}</Text><Pressable onPress={() => upd({ times: d.times.filter((_, j) => j !== i) })}><Text style={s.mute}>Remove</Text></Pressable></View>)}
            <View style={[s.row, { marginTop: 12 }]}>
              <Btn t={String(nh)} onPress={() => setNh(nh % 12 + 1)} style={{ width: 64 }} />
              <Btn t={String(nm).padStart(2, '0')} onPress={() => setNm((nm + 5) % 60)} style={{ width: 64 }} />
              <Btn t={nap} onPress={() => setNap(nap === 'AM' ? 'PM' : 'AM')} style={{ width: 64 }} />
              <Btn t="Add" onPress={() => upd({ times: [...d.times, { h: (nh % 12) + (nap === 'PM' ? 12 : 0), m: nm }] })} style={{ flex: 1, backgroundColor: C.card }} />
            </View>
            <Text style={[s.mute, { marginTop: 6 }]}>Tap the hour, minutes and AM/PM to change them.</Text>
          </View>
          <View style={s.card}>
            <Text style={s.h2}>Doom-scroll nudges</Text>
            <Text style={s.mute}>A question every so often between 7 AM and 10 PM.</Text>
            <View style={[s.row, { flexWrap: 'wrap', marginTop: 10 }]}>{[[0, 'Off'], [15, '15 min'], [30, '30 min'], [60, '1 hr'], [120, '2 hr'], [180, '3 hr']].map(([m, l]) => <Btn key={m} t={l} onPress={() => upd({ nudge: m })} style={d.nudge === m ? {} : { backgroundColor: C.card }} />)}</View>
          </View>
          <View style={s.card}>
            <Text style={s.h2}>Write your own question</Text>
            <TextInput style={s.input} placeholder="Type a yes or no question" placeholderTextColor={C.mute} value={cIn} onChangeText={setCIn} />
            <Btn t="Add question" style={{ marginTop: 10 }} onPress={() => { if (cIn.trim()) { upd({ custom: [...d.custom, cIn.trim()] }); setCIn(''); } }} />
            {d.custom.map((q, i) => <Pressable key={i} onPress={() => upd({ custom: d.custom.filter((_, j) => j !== i) })}><Text style={[s.mute, { marginTop: 8 }]}>{q}  (tap to remove)</Text></Pressable>)}
          </View>
        </>)}
      </ScrollView>

      <View style={s.nav}>{[['today', '🏠', 'Today'], ['goals', '🎯', 'Goals'], ['settings', '⚙️', 'Settings']].map(([k, e, l]) => (
        <Pressable key={k} style={[s.navB, tab === k && { backgroundColor: C.card }]} onPress={() => setTab(k)}><Text style={{ fontSize: 20 }}>{e}</Text><Text style={[s.mute, { fontSize: 12, fontWeight: '700' }, tab === k && { color: C.ink }]}>{l}</Text></Pressable>
      ))}</View>

      {gate && <Gate qs={gate} goal={mainGoal && !mainGoal.done ? mainGoal.title : ''} onDone={() => { upd({ log: [...d.log, dk()] }); setGate(null); }} />}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  h1: { color: C.ink, fontSize: 34, fontWeight: '800', marginVertical: 10 },
  h2: { color: C.ink, fontSize: 20, fontWeight: '700' },
  card: { backgroundColor: C.card, borderRadius: 24, padding: 18, marginTop: 12 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  mute: { color: C.mute, fontSize: 15 }, mute2: { color: 'rgba(255,255,255,.85)', fontSize: 16, marginTop: 4 },
  ink: { color: C.ink, fontSize: 16 }, bold: { color: C.ink, fontWeight: '700' },
  big2: { color: C.ink, fontSize: 30, fontWeight: '800' },
  clock: { color: '#fff', fontSize: 56, fontWeight: '800', textAlign: 'center', marginVertical: 14 },
  btn: { backgroundColor: C.a, paddingVertical: 13, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center' },
  btnT: { color: '#fff', fontWeight: '700', fontSize: 15 },
  input: { backgroundColor: 'rgba(255,255,255,.08)', color: C.ink, borderRadius: 14, padding: 12, fontSize: 16, marginTop: 10 },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 6, padding: 10, paddingBottom: 26, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: '#2b2a4d' },
  navB: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 16 },
  gateQ: { color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 10, marginBottom: 14 },
  big: { flex: 1, paddingVertical: 22, borderRadius: 22, alignItems: 'center' }, bigT: { color: '#fff', fontSize: 21, fontWeight: '800' },
});