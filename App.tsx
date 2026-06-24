import React, { useEffect, useState } from 'react';
import { SafeAreaView, Text, StyleSheet, Button, View } from 'react-native';
import { addVectorToIndex, searchNearestVector } from './src/native/Faiss';

export default function App() {
  const [result, setResult] = useState<string>('Not evaluated');

  const runVectorTest = async () => {
    try {
      // Add mock 3D structural embeddings
      await addVectorToIndex([1.0, 2.0, 3.0]); // Index 0
      await addVectorToIndex([10.0, 20.0, 30.0]); // Index 1
      
      // Query closest match to second vector
      const closestMatch = await searchNearestVector([9.5, 19.0, 31.2]);
      setResult(`Nearest vector index match: ${closestMatch} (Expected: 1)`);
    } catch (e: any) {
      setResult(`Error: ${e.message}`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.box}>
        <Text style={styles.title}>Local FAISS Integration Test</Text>
        <Button title="Execute Vector Matrix Match" onPress={runVectorTest} />
        <Text style={styles.output}>{result}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: '#F5FCFF' },
  box: { padding: 20, alignItems: 'center' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  output: { marginTop: 20, fontSize: 16, color: '#333' },
});