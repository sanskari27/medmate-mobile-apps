import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Button, Icon, Text } from '@medmate/base-components';
import { brand, semantic, spacing } from '@medmate/theme';
import { StyleSheet } from 'react-native';

import { configuredApiBaseUrl } from '../../../../config/env';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppSelector } from '../../../../hooks/use-store';
import { ApiError } from '../../../../services/api/problem';
import { FlowHeader } from '../../components/FlowHeader/FlowHeader';
import { createPrescriptionApi } from '../../api/prescription.api';
import type { PickedFile } from '../../types/prescription';
import { pickPrescriptionDocument, takePrescriptionPhoto } from '../../utils/capture';
import {
  addHint,
  addPrescription,
  addTypes,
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

export function UploadPrescriptionScreen() {
  const navigation = useNavigation<Navigation>();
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
      navigation.replace('PrescriptionDetail', { uploadId: saved.id });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.detail : 'Prescription could not be sent');
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <FlowHeader title={uploadTitle} subtitle={uploadSubtitle} onBack={() => navigation.goBack()} />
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
        <Pressable accessibilityRole="button" accessibilityLabel={consultLink} onPress={() => undefined}>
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
        <Button label={sendPrescription} tone="filled" size="large" disabled={sending} onPress={() => void send()} />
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
  card: { backgroundColor: semantic.surface, borderRadius: 16, padding: spacing.lg, gap: spacing.sm },
  bar: { padding: spacing.lg, backgroundColor: semantic.surface },
});
