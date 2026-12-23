import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Icon, Text, useTheme } from '@medmate/base-components';
import { brand, mint } from '@medmate/theme';

import { useAppDispatch, useAppSelector } from '../../../../hooks/use-store';
import { loadWallet } from '../../../home/store/home.slice';
import { rupee } from '../../../home/utils/copy';
import { selectHomeBalance } from '../../../../store/selectors/home.selectors';
import { AccountFrame } from '../../components/AccountFrame';
import { useAccountStyles } from '../../components/account.styles';
import { loadReferral } from '../../store/profile.slice';
import { shareText } from '../../utils/share';
import {
  copyCode,
  copyMessage,
  friendSaves,
  howItWorks,
  hundred,
  inviteAction,
  inviteFriends,
  inviteMessage,
  inviteMessageTitle,
  invitesNote,
  moneyBalance,
  moneyBalanceDetail,
  referLead,
  referTitle,
  referralTerms,
  referralTermsBody,
  shareCode,
  shareCodeDetail,
  stepLabel,
  theySave,
  theySaveDetail,
  youBothGet,
  youGet,
  youGetDetail,
  youGetMoney,
  yourCode,
} from '../../utils/copy';

export function ReferScreen({
  onBack,
  onCheckout,
}: {
  onBack: () => void;
  onCheckout: () => void;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  const dispatch = useAppDispatch();
  const code = useAppSelector((state) => state.profile.referralCode) ?? '';
  const balance = useAppSelector(selectHomeBalance);
  const [termsOpen, setTermsOpen] = useState(false);

  useEffect(() => {
    void dispatch(loadReferral());
    void dispatch(loadWallet());
  }, [dispatch]);

  const message = inviteMessage(code);

  return (
    <AccountFrame
      title={referTitle}
      onBack={onBack}
      header={
        <View style={styles.headerCopy}>
          <Text variant="eyebrow" color={brand.gold}>
            {inviteFriends}
          </Text>
          <Text variant="largeTitle" color={semantic.textOnBrand}>
            {youBothGet}
            <Text variant="largeTitle" color={brand.gold}>
              {hundred}
            </Text>
          </Text>
          <Text variant="footnote" color={mint[200]}>
            {referLead}
          </Text>
        </View>
      }
      footer={<Button label={inviteAction} tone="filled" onPress={() => void shareText(message)} />}
    >
      <View style={styles.raised}>
        <Text variant="eyebrow" color={semantic.textMuted}>
          {yourCode}
        </Text>
        <View style={styles.row}>
          <Text variant="largeTitle" color={semantic.textBrand} style={styles.code}>
            {code}
          </Text>
          <Button label={copyCode} tone="mint" size="small" onPress={() => void shareText(code)} />
        </View>
        <View style={styles.split}>
          <View style={styles.rowCopy}>
            <Text variant="amount" color={semantic.textBrand}>
              {hundred}
            </Text>
            <Text variant="caption1" color={semantic.textMuted}>
              {friendSaves}
            </Text>
          </View>
          <View style={styles.rowCopy}>
            <Text variant="amount" color={semantic.textBrand}>
              {hundred}
            </Text>
            <Text variant="caption1" color={semantic.textMuted}>
              {youGetMoney}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.card}>
        <Text variant="headline">
          {howItWorks.replace('works', '')}
          <Text variant="headline" color={semantic.textAccent}>
            works
          </Text>
        </Text>
        <Step icon="share" title={shareCode} detail={shareCodeDetail} step={1} filled />
        <Step icon="percent" title={theySave} detail={theySaveDetail} step={2} filled />
        <Step icon="wallet" title={youGet} detail={youGetDetail} step={3} filled={false} />
      </View>
      <View style={styles.card}>
        <Text variant="eyebrow" color={semantic.textAccentStrong}>
          {inviteMessageTitle}
        </Text>
        <Text variant="footnote">{message}</Text>
        <Button
          label={copyMessage}
          tone="outline"
          size="small"
          onPress={() => void shareText(message)}
        />
      </View>
      <Button
        label={moneyBalance(balance === null ? rupee(0) : rupee(balance))}
        tone="gold"
        onPress={onCheckout}
      />
      <Text variant="footnote">{moneyBalanceDetail}</Text>
      <View style={styles.note}>
        <Icon name="user" size={24} color={semantic.textAccent} />
        <Text variant="footnote" style={styles.noteCopy}>
          {invitesNote}
        </Text>
      </View>
      <Button label={referralTerms} tone="outline" onPress={() => setTermsOpen((open) => !open)} />
      {termsOpen ? <Text variant="footnote">{referralTermsBody}</Text> : null}
    </AccountFrame>
  );
}

function Step({
  icon,
  title,
  detail,
  step,
  filled,
}: {
  icon: 'share' | 'percent' | 'wallet';
  title: string;
  detail: string;
  step: number;
  filled: boolean;
}) {
  const styles = useAccountStyles();
  const { semantic } = useTheme();
  return (
    <View style={styles.row}>
      <View
        style={[styles.step, { backgroundColor: filled ? semantic.anchor : semantic.tintStrong }]}
      >
        <Icon name={icon} size={20} color={filled ? semantic.textOnBrand : semantic.textAccent} />
      </View>
      <View style={styles.rowCopy}>
        <Text variant="subheadlineEmphasized">{title}</Text>
        <Text variant="caption1" color={semantic.textMuted}>
          {detail}
        </Text>
      </View>
      <Text variant="eyebrow" color={semantic.textMuted}>
        {stepLabel(step)}
      </Text>
    </View>
  );
}
