import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Button, Icon, Text, themedStyles, useTheme, Pressable } from '@medmate/base-components';
import { radii, spacing } from '@medmate/theme';

import { configuredApiBaseUrl } from '../../../../config/env';
import type { DashboardStackParamList } from '../../../dashboard/screens/DashboardScreen/DashboardScreen';
import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { runCartAction } from '../../../home/store/cart.thunks';
import { ApiError } from '../../../../services/api/problem';
import { ChoiceChip } from '../../../care/components/ChoiceChip';
import { loadFamily } from '../../../care/store/care.slice';
import { youTag } from '../../../care/utils/copy';
import { FlowHeader } from '../../components/FlowHeader/FlowHeader';
import { createPrescriptionApi } from '../../api/prescription.api';
import type { PickedFile } from '../../types/prescription';
import {
  pickPrescriptionDocument,
  takePrescriptionPhoto,
  type PickResult,
} from '../../utils/capture';
import {
  addHint,
  addMemberChip,
  addPage,
  addPrescription,
  addTypes,
  attachToCart,
  cameraDenied,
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
  whoFor,
} from '../../utils/copy';
import { prescriptionFileProblem, prescriptionFileType } from '../../utils/file';
import { fileNameForPatient, isPdf } from '../../utils/pages';
import { doctorCallQuestion } from '../../../profile/utils/copy';

type Navigation = NativeStackNavigationProp<DashboardStackParamList>;
type UploadRoute = RouteProp<DashboardStackParamList, 'UploadPrescription'>;

export function UploadPrescriptionScreen() {
  const styles = useStyles();
  const { semantic } = useTheme();
  const navigation = useNavigation<Navigation>();
  const insets = useSafeAreaInsets();
  const route = useRoute<UploadRoute>();
  const purpose = route.params?.purpose ?? 'library';
  const dispatch = useAppDispatch();
  const token = useAppSelector((state) => state.auth.session?.accessToken ?? null);
  const family = useAppSelector((state) => state.care.family);
  const api = useMemo(() => createPrescriptionApi(configuredApiBaseUrl()), []);
  const [pages, setPages] = useState<PickedFile[]>([]);
  const [memberId, setMemberId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const reloadFamily = useCallback(() => {
    void dispatch(loadFamily());
  }, [dispatch]);
  useFocusEffect(reloadFamily);

  useEffect(() => {
    if (memberId !== null) return;
    const self = family.find((member) => member.relation === 'self');
    if (self) setMemberId(self.id);
    else if (family[0]) setMemberId(family[0].id);
  }, [family, memberId]);

  function applyPick(result: PickResult) {
    if (result.kind === 'denied') {
      setError(cameraDenied);
      return;
    }
    if (result.kind === 'cancelled') return;
    const incoming = result.kind === 'files' ? result.files : [result.file];
    const next: PickedFile[] = [];
    for (const item of incoming) {
      const file = {
        ...item,
        type: prescriptionFileType(item.name, item.type),
      };
      const problem = prescriptionFileProblem(file.name, file.type, file.size);
      if (problem !== null) {
        setError(problem);
        return;
      }
      next.push(file);
    }
    setError(null);
    setPages((current) => [...current, ...next]);
  }

  function pickFailed() {
    setError('File could not be opened');
  }

  async function send() {
    if (token === null) {
      setError('Sign in to continue');
      return;
    }
    if (pages.length === 0) {
      setError(chooseFile);
      return;
    }
    setSending(true);
    setError(null);
    try {
      const patient = patientLabel(family, memberId);
      const saved = await api.upload(
        token,
        pages.map((page) => ({ ...page, name: fileNameForPatient(page.name, patient) })),
        memberId,
      );
      if (purpose === 'cart') {
        const result = await dispatch(runCartAction({ kind: 'prescription', uploadId: saved.id }));
        if (!runCartAction.fulfilled.match(result)) {
          setError(result.payload as string);
          return;
        }
        navigation.navigate('Cart', undefined, { pop: true });
        return;
      }
      if (purpose === 'request') {
        // navigate pushes a second form and drops what was already entered
        navigation.popTo('MedicineRequest', { prescriptionUploadId: saved.id }, { merge: true });
        return;
      }
      navigation.replace('PrescriptionDetail', { uploadId: saved.id, purpose });
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.detail
          : caught instanceof Error
            ? caught.message
            : 'Prescription could not be sent',
      );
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
        <View style={styles.card}>
          <Text variant="title3">{whoFor}</Text>
          <View style={styles.chips}>
            {family.length === 0 ? (
              <ChoiceChip label={youTag} selected onPress={() => setMemberId(null)} />
            ) : (
              family.map((person) => (
                <ChoiceChip
                  key={person.id}
                  label={person.relation === 'self' ? youTag : person.displayName}
                  selected={memberId === person.id}
                  onPress={() => setMemberId(person.id)}
                />
              ))
            )}
            <ChoiceChip
              label={addMemberChip}
              selected={false}
              onPress={() => navigation.navigate('FamilyMember')}
            />
          </View>
        </View>
        <View style={styles.drop}>
          {pages.length === 0 ? (
            <>
              <Icon name="rx-up" size={32} color={semantic.textAccent} />
              <Text variant="title3">{addPrescription}</Text>
              <Text variant="footnote" color={semantic.textMuted}>
                {addHint}
              </Text>
              <Text variant="caption1" color={semantic.textMuted}>
                {addTypes}
              </Text>
            </>
          ) : (
            <View style={styles.thumbs}>
              {pages.map((page, index) => (
                <View key={`${page.uri}-${index}`} style={styles.thumb}>
                  {isPdf(page) ? (
                    <View style={styles.pdfThumb}>
                      <Icon name="rx-doc" size={22} color={semantic.textAccent} />
                      <Text variant="caption1" numberOfLines={2}>
                        {page.name}
                      </Text>
                    </View>
                  ) : (
                    <Image
                      accessibilityLabel={page.name}
                      source={{ uri: page.uri }}
                      style={styles.thumbImage}
                    />
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${page.name}`}
                    onPress={() => {
                      setPages((current) => current.filter((_, at) => at !== index));
                    }}
                    style={styles.remove}
                  >
                    <Icon name="x" size={14} color={semantic.textOnBrand} />
                  </Pressable>
                </View>
              ))}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={addPage}
                onPress={() => {
                  void pickPrescriptionDocument().then(applyPick, pickFailed);
                }}
                style={styles.addThumb}
              >
                <Icon name="plus" size={22} color={semantic.textAccent} />
                <Text variant="caption1" color={semantic.textAccent}>
                  {addPage}
                </Text>
              </Pressable>
            </View>
          )}
          <View style={styles.row}>
            <Button
              label={takePhoto}
              tone="outline"
              onPress={() => {
                void takePrescriptionPhoto().then(applyPick);
              }}
            />
            <Button
              label={uploadFile}
              tone="filled"
              onPress={() => {
                void pickPrescriptionDocument().then(applyPick, pickFailed);
              }}
            />
          </View>
          {error ? (
            <Text variant="footnote" color={semantic.danger}>
              {error}
            </Text>
          ) : null}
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
          onPress={() => navigation.navigate('Help', { question: doctorCallQuestion })}
        >
          <Text variant="footnote" color={semantic.textAccent}>
            {consultLink}
          </Text>
        </Pressable>
      </ScrollView>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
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

function patientLabel(
  family: readonly { id: string; displayName: string; relation: string }[],
  memberId: string | null,
): string {
  const chosen = family.find((member) => member.id === memberId);
  if (!chosen || chosen.relation === 'self') return youTag;
  return chosen.displayName;
}

const useStyles = themedStyles(({ semantic }) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: semantic.page },
    content: { padding: spacing.lg, gap: spacing.lg },
    drop: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: semantic.border,
      padding: spacing.lg,
      gap: spacing.sm,
      alignItems: 'center',
    },
    row: { flexDirection: 'row', gap: spacing.sm },
    card: {
      backgroundColor: semantic.surface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: semantic.border,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignSelf: 'stretch' },
    thumb: { width: 88, height: 88 },
    thumbImage: { width: 88, height: 88, borderRadius: radii.md },
    pdfThumb: {
      width: 88,
      height: 88,
      borderRadius: radii.md,
      backgroundColor: semantic.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xs,
      gap: spacing.xxs,
    },
    addThumb: {
      width: 88,
      height: 88,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: semantic.border,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xxs,
    },
    remove: {
      position: 'absolute',
      top: spacing.xs,
      right: spacing.xs,
      width: spacing.xl,
      height: spacing.xl,
      borderRadius: radii.pill,
      backgroundColor: semantic.anchor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    bar: { padding: spacing.lg, backgroundColor: semantic.surface },
  }),
);
