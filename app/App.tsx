// Guscio nativo: carica il gioco (un solo file HTML) e gli presta salvataggio, vibrazione, tasto Indietro e aggiornamenti.
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, ToastAndroid, View } from 'react-native';
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { PACKS } from './packs';

void SplashScreen.preventAutoHideAsync();
const INK = '#120d14';
const main = () => new File(Paths.document, 'save.json');
const spare = () => new File(Paths.document, 'save.bak.json');
/** Due copie alternate: se l'app viene chiusa a metà scrittura, l'altra è intatta. */
function readSave(): string | undefined {
  for (const f of [main(), spare()]) try { if (f.exists) { const t = f.textSync(); JSON.parse(t); return t; } } catch { /* prova la copia */ }
}
function writeSave(raw: string) { try { JSON.parse(raw); spare().write(raw); main().write(raw); } catch (e) { console.warn('salvataggio', e); } }

function Game() {
  useKeepAwake();
  const web = useRef<WebView<{}>>(null), ins = useSafeAreaInsets(), quit = useRef(0), first = useRef(ins);
  const [html, setHtml] = useState<string>(), [key, setKey] = useState(0);
  const js = useCallback((s: string) => web.current?.injectJavaScript(`try{${s}}catch(e){};true;`), []);
  useEffect(() => { void (async () => {
    const [a] = await Asset.loadAsync(require('./assets/game.html')), raw = await new File(a!.localUri!).text();
    const boot = { save: readSave(), insets: { top: first.current.top, bottom: first.current.bottom }, build: `0.1.0 ${Updates.updateId?.slice(0, 6) ?? 'apk'}` };
    const inject = `<script>window.__ERRATA_BOOT__=${JSON.stringify(boot).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')}</script>`;
    setHtml(raw.replace('<head>', () => '<head>' + inject));
  })().catch(e => { console.error(e); void SplashScreen.hideAsync(); }); }, [key]);
  useEffect(() => { js(`window.__errataInsets(${ins.top},${ins.bottom})`); }, [ins.top, ins.bottom, js]);
  useEffect(() => {
    const a = AppState.addEventListener('change', s => js(`window.__errataActive(${s === 'active'})`));
    const b = BackHandler.addEventListener('hardwareBackPress', () => { js(`if(!window.__errataBack())window.ReactNativeWebView.postMessage('{"type":"exit"}')`); return true; });
    return () => { a.remove(); b.remove(); };
  }, [js]);
  /** The page asks for a file; it travels as base64 in slices so that no single message is heavy. */
  const send = async (name: string) => {
    const say = (i: number, n: number, s: string) => web.current?.injectJavaScript(`window.__errataPack(${JSON.stringify(name)},${i},${n},"${s}");true;`);
    try { const [a] = await Asset.loadAsync(PACKS[name]!), s = await new File(a!.localUri!).base64(), L = 393216, n = Math.ceil(s.length / L); for (let i = 0; i < n; i++) say(i, n, s.slice(i * L, (i + 1) * L)); }
    catch (e) { console.warn('pack', name, e); say(0, 0, ''); }
  };
  const onMessage = (e: WebViewMessageEvent) => {
    let m: { type: string; data?: unknown }; try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'save' && typeof m.data === 'string') writeSave(m.data);
    else if (m.type === 'pack' && typeof m.data === 'string') void send(m.data);
    else if (m.type === 'ready') void SplashScreen.hideAsync();
    else if (m.type === 'haptic') void (m.data === 'success' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(m.data === 'heavy' ? Haptics.ImpactFeedbackStyle.Heavy : m.data === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light)).catch(() => {});
    else if (m.type === 'exit') { if (Date.now() - quit.current < 2200) BackHandler.exitApp(); else { quit.current = Date.now(); ToastAndroid.show('Press back again to leave', ToastAndroid.SHORT); } }
  };
  if (!html) return <View style={st.fill} />;
  return <WebView<{}> key={key} ref={web} style={st.fill} containerStyle={st.fill} originWhitelist={['*']} source={{ html, baseUrl: 'https://errata.invalid/' }}
    onMessage={onMessage} javaScriptEnabled domStorageEnabled mediaPlaybackRequiresUserAction={false} textZoom={100} overScrollMode="never" bounces={false} scrollEnabled={false}
    setBuiltInZoomControls={false} setSupportMultipleWindows={false} allowsLinkPreview={false} androidLayerType="hardware" onLoadEnd={() => setTimeout(() => void SplashScreen.hideAsync(), 2500)}
    onShouldStartLoadWithRequest={r => r.url.startsWith('https://errata.invalid') || r.url.startsWith('about:') || r.url.startsWith('data:')}
    onRenderProcessGone={() => { setHtml(undefined); setKey(k => k + 1); }} />;
}
export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics} style={st.fill}><StatusBar hidden /><NavigationBar hidden /><Game /></SafeAreaProvider>;
}
const st = StyleSheet.create({ fill: { flex: 1, backgroundColor: INK } });
