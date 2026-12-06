import type { IconName } from '@medmate/base-components';

export const helpTopics: { label: string; icon: IconName }[] = [
  { label: 'Orders', icon: 'bag' },
  { label: 'Pickup', icon: 'box' },
  { label: 'Pay', icon: 'wallet' },
  { label: 'Navigation', icon: 'pin' },
  { label: 'Account', icon: 'user' },
  { label: 'Safety', icon: 'shield' },
];

export const helpFaqs: { topic: string; question: string; answer: string }[] = [
  {
    topic: 'Orders',
    question: 'Why am I not getting orders?',
    answer:
      'Stay online near the pharmacies you cover. Offers go to the nearest online rider, one at a time. A weak location fix or being offline hides you from the next offer.',
  },
  {
    topic: 'Orders',
    question: 'Can I decline an order?',
    answer:
      'Yes. Decline on the offer sheet. It does not change the pay on that order. It only counts toward slot bonuses. A missed ring is not a decline.',
  },
  {
    topic: 'Orders',
    question: 'The offer disappeared before I accepted',
    answer:
      'Each offer has a short timer. When it ends, the order is offered to another rider. Stay on the home screen so the next one can open.',
  },
  {
    topic: 'Pickup',
    question: 'What if the seal is broken?',
    answer:
      'Do not take the parcel. Leave it with the pharmacy and tap Problem. A broken seal is not something to photograph and carry.',
  },
  {
    topic: 'Pickup',
    question: 'How do I photograph the parcel?',
    answer:
      'At the pharmacy, confirm the seal, then take one photo where the seal and the label are both visible. Order picked stays locked until that photo is saved.',
  },
  {
    topic: 'Pickup',
    question: 'The pharmacy says the order is not ready',
    answer:
      'Wait with the pharmacist. Do not mark the order picked until the sealed parcel is in your hand. Call the store from the trip screen if the counter cannot find it.',
  },
  {
    topic: 'Pickup',
    question: 'What do I carry on a prescription order?',
    answer:
      'Only the sealed parcel. The pharmacist has already checked the prescription. You never see it and you never carry it.',
  },
  {
    topic: 'Pay',
    question: 'When do I get paid?',
    answer:
      'Pay is estimated on the offer and locked when that offer is made. Completed deliveries show on Earning. Payouts use the bank account or UPI ID from onboarding.',
  },
  {
    topic: 'Pay',
    question: 'The cash to collect does not match',
    answer:
      'Collect only the amount shown on the trip. If the pharmacist or customer quotes another figure, do not settle it yourself. Tap Problem so support can see the order.',
  },
  {
    topic: 'Pay',
    question: 'Does declining change my pay?',
    answer: 'No. Declining never changes the rupees on an order. It can affect a slot bonus only.',
  },
  {
    topic: 'Navigation',
    question: 'I cannot find the pharmacy',
    answer:
      'Use Navigate on the trip. It opens Google Maps to the pharmacy pin. Call store if the entrance is not the one on the map.',
  },
  {
    topic: 'Navigation',
    question: 'The customer is not answering',
    answer:
      'The street address stays hidden until after pickup. If you still cannot reach them at the drop, wait a few minutes and call again, then tap Problem.',
  },
  {
    topic: 'Navigation',
    question: 'Location says unavailable',
    answer:
      'Allow location for MedMate, including while you are on duty. Without a fresh fix the app cannot place you near pharmacies or send offers.',
  },
  {
    topic: 'Account',
    question: 'How do I go online and offline?',
    answer:
      'Home has one duty control. Go online to receive offers. Go offline is refused while a delivery is still assigned to you.',
  },
  {
    topic: 'Account',
    question: 'My documents were rejected',
    answer:
      'The status screen says what to fix. Update the photo or the number, then submit again. An approved profile cannot be edited from the app.',
  },
  {
    topic: 'Account',
    question: 'The app will not let me go offline',
    answer:
      'Finish the active delivery first. Go offline stays locked from the moment an order is assigned until that trip is no longer yours.',
  },
  {
    topic: 'Safety',
    question: 'What does SOS call?',
    answer:
      'SOS dials the emergency phone you saved when you joined. It does not open a chat. In a medical emergency, call 112 or go to the nearest hospital.',
  },
  {
    topic: 'Safety',
    question: 'What if I have an accident?',
    answer:
      'Move to a safe place if you can, press SOS, and call 112 if anyone is hurt. Do not continue the delivery until you are able to.',
  },
];

export function visibleFaqs(topic: string, query: string): typeof helpFaqs {
  const needle = query.trim().toLowerCase();
  if (needle) {
    return helpFaqs.filter(
      (item) =>
        item.question.toLowerCase().includes(needle) || item.answer.toLowerCase().includes(needle),
    );
  }
  return helpFaqs.filter((item) => item.topic === topic);
}

export function openedQuestion(topic: string): string | null {
  return visibleFaqs(topic, '')[0]?.question ?? null;
}

export function helpTopicRows(): (typeof helpTopics)[] {
  return [helpTopics.slice(0, 3), helpTopics.slice(3)];
}
