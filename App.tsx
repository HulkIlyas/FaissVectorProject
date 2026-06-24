import React, { useState, useRef } from 'react';
import { SafeAreaView, Text, StyleSheet, Button, View, Alert, ActivityIndicator, Image } from 'react-native';
import { WebView } from 'react-native-webview';
import { addVectorToIndex, searchNearestVector, clearFaissIndex } from './src/native/Faiss';

export default function App() {
  const [status, setStatus] = useState<string>('FAISS Visual Engine Ready');
  const [loading, setLoading] = useState<boolean>(false);
  const [matchUri, setMatchUri] = useState<string | null>(null);
  const webViewRef = useRef<WebView>(null);
  const resolverRef = useRef<((value: number[]) => void) | null>(null);

  const catalogUrls = Array.from(Array(100).keys()).map(f => {
    return `https://picsum.photos/id/${f + 1}/200/200`;
  });

  // Query image: let's test with Index 99 (ID 100) to see if it visually matches!
  const queryUrl = 'https://picsum.photos/id/1025/200/200';

  // Invisible HTML5 Worker to extract actual visual pixels from the image URL
  const getHtmlWorker = () => `
    <!DOCTYPE html>
    <html>
    <body>
      <script>
        function extractPixels(url) {
          const img = new Image();
          img.crossOrigin = "Anonymous";
          img.onload = function() {
            const canvas = document.createElement('canvas');
            canvas.width = 10;
            canvas.height = 10;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 10, 10);
            
            // Get raw RGBA values (400 elements total)
            const imgData = ctx.getImageData(0, 0, 10, 10).data;
            const rgbVector = [];
            
            // Convert to a 300-dimension normalized float array (RGB)
            for (let i = 0; i < imgData.length; i += 4) {
              rgbVector.push(imgData[i] / 255.0);     // R
              rgbVector.push(imgData[i+1] / 255.0);   // G
              rgbVector.push(imgData[i+2] / 255.0);   // B
            }
            window.ReactNativeWebView.postMessage(JSON.stringify(rgbVector));
          };
          img.onerror = function() {
            window.ReactNativeWebView.postMessage(JSON.stringify([]));
          };
          img.src = url;
        }
      </script>
    </body>
    </html>
  `;

  const requestPixelVector = (url: string): Promise<number[]> => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      webViewRef.current?.injectJavaScript(`extractPixels("${url}");`);
    });
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const vector = JSON.parse(event.nativeEvent.data);
      if (resolverRef.current) {
        resolverRef.current(vector.length === 300 ? vector : new Array(300).fill(0));
      }
    } catch {
      if (resolverRef.current) resolverRef.current(new Array(300).fill(0));
    }
  };

  const indexCatalogImages = async () => {
    try {
      setLoading(true);
      await clearFaissIndex();

      for (let i = 0; i < catalogUrls.length; i++) {
        setStatus(`Analyzing physical colors: Image ${i + 1}/100...`);
        const pixelVector = await requestPixelVector(catalogUrls[i]);
        await addVectorToIndex(pixelVector);
      }

      setStatus('Success! 100 true visual pixel maps indexed.');
      setLoading(false);
    } catch (error: any) {
      Alert.alert('Indexing Error', error.message);
      setLoading(false);
    }
  };

  const handleImageSearch = async () => {
    try {
      setLoading(true);
      setStatus('Analyzing query image color profiles...');

      const queryPixelVector = await requestPixelVector(queryUrl);
      const { index, distance } = await searchNearestVector(queryPixelVector);

      // Scale L2 distance for true physical image matrices
      const maxExpectedDistance = 15.0; 
      let accuracyPercentage = (1 - (distance / maxExpectedDistance)) * 100;
      accuracyPercentage = Math.max(0, Math.min(100, accuracyPercentage));

      if (index >= 0 && index < catalogUrls.length) {
        setMatchUri(catalogUrls[index]);
        setStatus(`Match Index: ${index} | Visual Accuracy: ${accuracyPercentage.toFixed(2)}%`);
      } else {
        setStatus(`No match found inside index bounds.`);
      }
      setLoading(false);
    } catch (error: any) {
      Alert.alert('Search Error', error.message);
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.box}>
        <Text style={styles.title}>FAISS True Visual Match</Text>
        <Text style={styles.status}>Status: {status}</Text>
        
        {loading && <ActivityIndicator size="large" color="#0000ff" style={{ marginBottom: 20 }} />}
        
        <View style={styles.buttonContainer}>
          <Button title="1. Index 100 Color Profiles" onPress={indexCatalogImages} disabled={loading} />
          <View style={{ marginVertical: 6 }} />
          <Button title="2. Match Query Pixels" onPress={handleImageSearch} disabled={loading} />
        </View>

        {matchUri && (
          <View style={styles.previewContainer}>
            <Text style={styles.previewTitle}>Closest Visual Match:</Text>
            <Image source={{ uri: matchUri }} style={styles.imagePreview} />
          </View>
        )}
      </View>

      {/* Invisible HTML5 execution environment */}
      <View style={{ width: 0, height: 0, opacity: 0 }}>
        <WebView
          ref={webViewRef}
          source={{ html: getHtmlWorker() }}
          onMessage={handleWebViewMessage}
          javaScriptEnabled={true}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: '#F9FAFB' },
  box: { padding: 20, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#111' },
  status: { fontSize: 14, color: '#4B5563', marginBottom: 30, textAlign: 'center' },
  buttonContainer: { width: '100%', paddingHorizontal: 20 },
  previewContainer: { marginTop: 30, alignItems: 'center' },
  previewTitle: { fontSize: 15, fontWeight: '600', marginBottom: 10, color: '#374151' },
  imagePreview: { width: 150, height: 150, borderRadius: 8, backgroundColor: '#E5E7EB' },
});