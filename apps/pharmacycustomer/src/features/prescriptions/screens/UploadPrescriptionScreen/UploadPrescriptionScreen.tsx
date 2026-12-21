import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Button, Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

import { configuredApiBaseUrl } from '../../../../config/env';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { runCartAction } from '../../../home/store/cart.thunks';
import { ApiError } from '../../../../services/api/problem';
import { FlowHeader } from '../../components/FlowHeader/FlowHeader';
import { createPrescriptionApi } from '../../api/prescription.api';
import type { PickedFile } from '../../types/prescription';
import { pickPrescriptionDocument, takePrescriptionPhoto } from '../../utils/capture';
import {
  addHint,
  addPrescription,
  addTypes,
  attachToCart,
  chooseFile,
  consultLink,
  photoLines,
  photoTitle,
  sendPrescription,
  storedNote,
  takePhoto,
  uploadFile,
  uploadSubtitle,
  uploadTitle,
  validLines,
  validTitle,
} from '../../utils/copy';
import { prescriptionFileProblem } from '../../utils/file';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;
type UploadRoute = RouteProp<DashboardStackParamList, 'UploadPrescription'>;

export function UploadPrescriptionScreen() {
  const navigation = useNavigation<Navigation>();
  const route = useRoute<UploadRoute>();
  const purpose = route.params?.purpose ?? 'library';
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const api = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [file, setFile] = useState<PickedFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function choose(next: PickedFile | null) {
    if (next === null) return;
    const problem = prescriptionFileProblem(next.name, next.type, next.size);
    if (problem !== null) {
      setFile(null);
      setError(problem);
      return;
    }
    setError(null);
    setFile(next);
  }

  async function send() {
    if (token === null) {
      setError('Sign in to continue');
      return;
    }
    if (file === null) {
      setError(chooseFile);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const saved = await api.upload(token, file);
      if (purpose === 'cart') {
        const result = await dispatch(runCartAction({ kind: 'prescription', uploadId: saved.id }));
        if (!runCartAction.fulfilled.match(result)) {
          setError(result.payload as string);
          return;
        }
        navigation.navigate('Tabs', { screen: 'Cart' });
        return;
      }
      if (purpose === 'request') {
        // navigate pushes a second form and drops what was already entered
        navigation.popTo('MedicineRequest', { prescriptionUploadId: saved.id }, { merge: true });
        return;
      }
      navigation.replace('PrescriptionDetail', { uploadId: saved.id, purpose });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : 'Prescription could not be sent');
    } finally {
      setSending(false);
    }
  }

  const submitLabel = purpose === 'cart' ? attachToCart : sendPrescription;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <FlowHeader
        title={uploadTitle}
        subtitle={uploadSubtitle}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.drop}>
          <Icon name="rx-up" size={32} color={brand.green} />
          <Text variant="title3">{file?.name ?? addPrescription}</Text>
          <Text variant="footnote" color={semantic.textMuted}>
            {addHint}
          </Text>
          <Text variant="caption1" color={semantic.textMuted}>
            {addTypes}
          </Text>
          <View style={styles.row}>
            <Button
              label={takePhoto}
              tone="outline"
              onPress={() => {
                void takePrescriptionPhoto().then((picked) => choose(picked));
              }}
            />
            <Button
              label={uploadFile}
              tone="filled"
              onPress={() => {
                void pickPrescriptionDocument().then((picked) => choose(picked));
              }}
            />
          </View>
        </View>
        <View style={styles.card}>
          <Text variant="title3">{validTitle}</Text>
          {validLines.map((line) => (
            <Text key={line} variant="footnote">
              {line}
            </Text>
          ))}
        </View>
        <View style={styles.card}>
          <Text variant="title3">{photoTitle}</Text>
          {photoLines.map((line) => (
            <Text key={line} variant="footnote">
              {line}
            </Text>
          ))}
        </View>
        <Text variant="footnote" color={semantic.textMuted}>
          {storedNote}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={consultLink}
          onPress={() => undefined}
        >
          <Text variant="footnote" color={brand.green}>
            {consultLink}
          </Text>
        </Pressable>
        {error ? (
          <Text variant="footnote" color={semantic.danger}>
            {error}
          </Text>
        ) : null}
      </ScrollView>
      <View style={styles.bar}>
        <Button
          label={submitLabel}
          tone="filled"
          size="large"
          disabled={sending}
          onPress={() => void send()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: semantic.page },
  content: { padding: spacing.lg, gap: spacing.lg },
  drop: {
    backgroundColor: semantic.surface,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  card: {
    backgroundColor: semantic.surface,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  bar: { padding: spacing.lg, backgroundColor: semantic.surface },
});
