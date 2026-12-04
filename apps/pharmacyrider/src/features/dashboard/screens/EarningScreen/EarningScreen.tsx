import { RiderPage } from '../../components/RiderPage/RiderPage';
import { earningIntro, earningTab, emptyEarningBody, emptyEarningTitle } from '../../utils/copy';

export function EarningScreen() {
  return (
    <RiderPage
      title={earningTab}
      subtitle={earningIntro}
      cardTitle={emptyEarningTitle}
      cardBody={emptyEarningBody}
      icon="wallet"
    />
  );
}
