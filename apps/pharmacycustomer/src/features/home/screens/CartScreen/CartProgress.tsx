import { View } from 'react-native';
import { Icon, Text } from '@medmate/base-components';
import { brand, mint } from '@medmate/theme';

import type { BlockerStep } from '../../utils/cart-detail';
import { cartStepCart, cartStepPay, cartStepPharmacy, cartStepRx } from '../../utils/copy';
import { useCartScreenStyles } from './CartScreen.styles';

export type CartProgressProps = {
  done: Record<BlockerStep, boolean>;
};

export function CartProgress({ done }: CartProgressProps) {
  const styles = useCartScreenStyles();
  const steps = [
    { key: 'cart' as const, label: cartStepCart, ok: done.cart },
    { key: 'pharmacy' as const, label: cartStepPharmacy, ok: done.pharmacy },
    { key: 'rx' as const, label: cartStepRx, ok: done.rx },
    { key: 'pay' as const, label: cartStepPay, ok: done.pay },
  ];
  const firstOpen = steps.findIndex((step) => !step.ok);
  const allDone = firstOpen < 0;

  return (
    <View style={styles.steps}>
      {steps.map((step, index) => {
        const active = !allDone && index === firstOpen;
        const lineDone = index > 0 && steps[index - 1]!.ok;
        return (
          <View key={step.key} style={styles.step}>
            <View style={styles.stepTrack}>
              {index === 0 ? (
                <View style={{ flex: 1 }} />
              ) : (
                <View style={[styles.stepLine, lineDone || allDone ? styles.stepLineDone : null]} />
              )}
              <View
                style={[
                  styles.stepDot,
                  step.ok || allDone
                    ? styles.stepDone
                    : active
                      ? styles.stepActive
                      : styles.stepTodo,
                ]}
              >
                {step.ok || allDone ? (
                  <Icon name="check" size={14} color={brand.forest} />
                ) : (
                  <Text variant="captionStrong" color={active ? brand.gold : mint[100]}>
                    {index + 1}
                  </Text>
                )}
              </View>
              {index === steps.length - 1 ? (
                <View style={{ flex: 1 }} />
              ) : (
                <View style={[styles.stepLine, step.ok || allDone ? styles.stepLineDone : null]} />
              )}
            </View>
            <Text variant="caption1" color={step.ok || active || allDone ? brand.gold : mint[100]}>
              {step.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
