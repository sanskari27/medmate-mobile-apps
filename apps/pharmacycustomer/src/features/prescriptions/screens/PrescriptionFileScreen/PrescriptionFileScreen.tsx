import { Button, Icon, Spinner, Text, Pressable } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { configuredApiBaseUrl } from '../../../../config/env';
import { useAppSelector } from '../../../../hooks/use-store';
import { ApiError } from '../../../../services/api/problem';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { createPrescriptionApi } from '../../api/prescription.api';
import type { UploadPage } from '../../types/prescription';
import { readFileBytes, writeCacheFile } from '../../utils/capture';
import { closeFile, fileFailed, fileLoading, viewFile } from '../../utils/copy';
import { pdfBase64 } from '../../utils/pages';
import { isImageType, pdfViewerHtml } from '../../utils/viewer';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;

type ShownPage = {
  key: string;
  image: boolean;
  uri: string | null;
  html: string | null;
};

export function PrescriptionFileScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<RouteProp<DashboardStackParamList, 'PrescriptionFile'>>();
  const insets = useSafeAreaInsets();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const api = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<ShownPage[]>([]);

  useEffect(() => {
    if (token === null) {
      setPhase('failed');
      setError('Sign in to continue');
      return;
    }
    let active = true;
    void api.read(token, route.params.uploadId).then(
      async (detail) => {
        try {
          const next: ShownPage[] = [];
          for (const page of detail.pages) {
            next.push(await loadPage(api, token, route.params.uploadId, page));
          }
          if (!active) return;
          setShown(next);
          setPhase('ready');
        } catch {
          if (!active) return;
          setPhase('failed');
          setError(fileFailed);
        }
      },
      (caught: unknown) => {
        if (!active) return;
        setPhase('failed');
        setError(caught instanceof ApiError ? caught.detail : fileFailed);
      },
    );
    return () => {
      active = false;
    };
  }, [api, route.params.uploadId, token]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={[styles.bar, { paddingTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={closeFile}
          onPress={() => navigation.goBack()}
          style={styles.close}
        >
          <Icon name="x" size={22} color={semantic.textOnBrand} />
        </Pressable>
        <Text variant="headline" color={semantic.textOnBrand}>
          {viewFile}
        </Text>
      </View>
      {phase === 'loading' ? <Spinner label={fileLoading} /> : null}
      {phase === 'failed' ? (
        <View style={styles.stack}>
          <Text variant="body" color={semantic.textOnBrand}>
            {error}
          </Text>
          <Button label={closeFile} tone="outline" onPress={() => navigation.goBack()} />
        </View>
      ) : null}
      {phase === 'ready' ? (
        <ScrollView style={styles.flex} contentContainerStyle={styles.pages}>
          {shown.map((page) =>
            page.image && page.uri ? (
              <ZoomImage key={page.key} uri={page.uri} />
            ) : page.uri ? (
              <WebView
                key={page.key}
                source={{ uri: page.uri }}
                originWhitelist={['*']}
                allowFileAccess
                style={styles.page}
                scalesPageToFit
              />
            ) : (
              <WebView
                key={page.key}
                source={{ html: page.html as string }}
                originWhitelist={['*']}
                style={styles.page}
                scalesPageToFit
              />
            ),
          )}
        </ScrollView>
      ) : null}
    </View>
  );
}

async function loadPage(
  api: ReturnType<typeof createPrescriptionApi>,
  token: string,
  uploadId: string,
  page: UploadPage,
): Promise<ShownPage> {
  const saved = await api.file(token, uploadId, page.index);
  const path = await writeCacheFile(`${page.index}-${page.fileName}`, saved.body);
  const image = isImageType(page.contentType);
  if (image || Platform.OS === 'ios') {
    return { key: String(page.index), image, uri: path, html: null };
  }
  return {
    key: String(page.index),
    image: false,
    uri: null,
    html: pdfViewerHtml(pdfBase64(await readFileBytes(path))),
  };
}

function ZoomImage({ uri }: { uri: string }) {
  return (
    <ScrollView
      style={styles.page}
      maximumZoomScale={4}
      minimumZoomScale={1}
      centerContent
      contentContainerStyle={styles.zoom}
    >
      <Image
        accessibilityLabel={viewFile}
        source={{ uri }}
        style={styles.image}
        resizeMode="contain"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.forest },
  flex: { flex: 1 },
  pages: { flexGrow: 1 },
  page: { width: '100%', height: 520 },
  bar: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  stack: { padding: spacing.lg, gap: spacing.md },
  zoom: { flexGrow: 1, justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
});
