import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, T } from '@/components/ui';
import { useClient } from '@/lib/auth';
import { openAddFood } from '@/lib/nav';
import { Space } from '@/lib/theme';

/** Point the camera at a barcode; the server looks it up (your foods first, then Open Food Facts). */
export default function ScanScreen() {
  const client = useClient();
  const [permission, requestPermission] = useCameraPermissions();
  const [status, setStatus] = useState<string | null>(null);
  const busy = useRef(false);
  const lastCode = useRef<string | null>(null);

  async function onScan({ data }: BarcodeScanningResult) {
    const code = data.replace(/\D/g, '');
    if (busy.current || code === lastCode.current || code.length < 6) return;
    busy.current = true;
    lastCode.current = code;
    setStatus(`Looking up ${code}…`);
    try {
      const { hit } = await client.barcode(code);
      if (hit) {
        router.back();
        openAddFood(hit, hit.servingG ?? undefined);
      } else {
        setStatus(`No product found for ${code}. Try searching by name.`);
      }
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Lookup failed');
    } finally {
      busy.current = false;
    }
  }

  if (!permission) return <Screen>{null}</Screen>;
  if (!permission.granted) {
    return (
      <Screen>
        <Card>
          <T>Shreddy needs the camera to read barcodes on food packaging.</T>
          <Button title="Allow camera" onPress={requestPermission} />
        </Card>
      </Screen>
    );
  }

  return (
    <View style={styles.fill}>
      <CameraView
        style={styles.fill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={onScan}
      />
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.frame} />
      </View>
      <View style={styles.footer}>
        <Card>
          <T>{status ?? 'Hold the barcode inside the frame.'}</T>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: '75%',
    height: 160,
    borderWidth: 3,
    borderColor: '#22c55e',
    borderRadius: 16,
  },
  footer: { position: 'absolute', left: Space.lg, right: Space.lg, bottom: Space.xl * 2 },
});
