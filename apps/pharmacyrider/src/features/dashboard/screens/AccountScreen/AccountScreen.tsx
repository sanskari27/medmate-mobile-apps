import { RiderPage } from '../../components/RiderPage/RiderPage';
import { useRiderName } from '../../rider-name';
import { accountIntro, accountName, accountTab } from '../../utils/copy';

export function AccountScreen() {
  const name = useRiderName();
  return (
    <RiderPage
      title={accountTab}
      subtitle={accountName(name)}
      cardTitle={accountTab}
      cardBody={accountIntro}
      icon="user"
    />
  );
}
