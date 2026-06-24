import React, {useState, useRef, useEffect} from 'react';
import {
  SafeAreaView, Text, StyleSheet, Button, View, TextInput,
} from 'react-native';
import {WebView} from 'react-native-webview';
import {Camera, useCameraDevice, useCameraPermission} from 'react-native-vision-camera';
import {addVectorToIndex, searchNearestVector, clearFaissIndex} from './src/native/Faiss';

export default function App() {
  const [status, setStatus] = useState('Train your object: 0/50 samples');
  const [objectName, setObjectName] = useState('My Object');
  const [sampleCount, setSampleCount] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [detection, setDetection] = useState<{box: {x: number, y: number, w: number, h: number}, conf: number} | null>(null);

  const webViewRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  const scanIntervalRef = useRef<any>(null);
  
  const device = useCameraDevice('back');
  const {hasPermission, requestPermission} = useCameraPermission();

  useEffect(() => {
    (async () => {
      const status = await requestPermission();
      if (!status) Alert.alert("Permission required for camera");
    })();
  }, []);

  const getHtmlWorker = () => `
    <!DOCTYPE html>
    <html><body><script>
      function getV(ctx, x, y, w, h) {
        const t = document.createElement('canvas'); t.width=10; t.height=10;
        const c = t.getContext('2d');
        c.drawImage(ctx.canvas, x, y, w, h, 0, 0, 10, 10);
        const d = c.getImageData(0,0,10,10).data;
        const v = []; for(let i=0; i<d.length; i+=4) v.push(d[i]/255, d[i+1]/255, d[i+2]/255);
        return v;
      }
      async function process(src, mode) {
        const img = new Image(); img.onload = () => {
          const c = document.createElement('canvas'); c.width=300; c.height=400;
          const x = c.getContext('2d'); x.drawImage(img, 0,0,300,400);
          if (mode === "INDEX") {
            window.ReactNativeWebView.postMessage(JSON.stringify({mode:"INDEX", data:getV(x, 90, 140, 120, 120)}));
          } else {
            const wins = [];
            for(let y=0; y<=280; y+=40) for(let z=0; z<=180; z+=40) 
              wins.push({v: getV(x,z,y,120,120), b:{x:z, y, w:120, h:120}});
            window.ReactNativeWebView.postMessage(JSON.stringify({mode:"SCAN", data:wins}));
          }
        }; img.src = src;
      }
    </script></html>
  `;

  const handleMessage = async (e: any) => {
    const msg = JSON.parse(e.nativeEvent.data);
    if (msg.mode === "INDEX") {
      await addVectorToIndex(msg.data);
      setSampleCount(c => c + 1);
      setStatus(`Training: ${sampleCount + 1}/50 samples collected.`);
    } else {
      let best = { conf: 0, b: null };
      for (let item of msg.data) {
        const {distance} = await searchNearestVector(item.v);
        const conf = Math.max(0, (1 - distance / 15) * 100);
        if (conf > 75 && conf > best.conf) best = { conf, b: item.b };
      }
      setDetection(best.b ? {box: best.b, conf: best.conf} : null);
    }
  };

  const capture = async (mode: "INDEX" | "SCAN") => {
    if (!cameraRef.current) return;
    const photo = await cameraRef.current.takePhoto();
    const resp = await fetch('file://' + photo.path);
    const blob = await resp.blob();
    const reader = new FileReader();
    reader.onloadend = () => webViewRef.current.injectJavaScript(`process("${reader.result}", "${mode}")`);
    reader.readAsDataURL(blob);
  };

  return (
    <View style={styles.container}>
      {device && (
        <Camera 
          ref={cameraRef} 
          style={StyleSheet.absoluteFill} 
          device={device} 
          isActive={true} 
          photo={true} 
        />
      )}
      
      {/* Absolute bounding box overlay */}
      {detection && (
        <View style={[styles.rect, {
          left: (detection.box.x / 300) * 100 + '%',
          top: (detection.box.y / 400) * 100 + '%',
          width: '40%',
          height: '30%'
        }]} />
      )}
      
      <View style={styles.controls}>
        <Text style={styles.status}>{status}</Text>
        <TextInput style={styles.input} value={objectName} onChangeText={setObjectName} />
        <View style={styles.buttonRow}>
          <Button title="Train" onPress={() => capture("INDEX")} />
          <Button title={isScanning ? "Stop" : "Scan"} onPress={() => isScanning ? (clearInterval(scanIntervalRef.current), setIsScanning(false)) : (setIsScanning(true), scanIntervalRef.current = setInterval(() => capture("SCAN"), 600))} />
          <Button title="Reset" color="red" onPress={async () => { await clearFaissIndex(); setSampleCount(0); setStatus("Index cleared."); }} />
        </View>
      </View>

      {/* Hidden worker: height/width 0 and zIndex -1 ensures it never overlaps the camera */}
      <View style={{height: 0, width: 0, zIndex: -1}}>
        <WebView 
          ref={webViewRef} 
          source={{html: getHtmlWorker()}} 
          onMessage={handleMessage} 
          javaScriptEnabled={true} 
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#000'},
  controls: {position: 'absolute', bottom: 0, width: '100%', padding: 20, backgroundColor: 'rgba(0,0,0,0.8)'},
  buttonRow: {flexDirection: 'row', justifyContent: 'space-between'},
  status: {color: '#fff', textAlign: 'center', marginBottom: 10},
  input: {backgroundColor: '#fff', padding: 8, borderRadius: 5, marginBottom: 10},
  rect: {position: 'absolute', borderWidth: 3, borderColor: '#0f0'}
});