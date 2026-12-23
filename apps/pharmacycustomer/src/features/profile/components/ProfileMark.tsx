import { Icon, Text, type TextProps } from '@medmate/base-components';
import { brand } from '@medmate/theme';

import { profileInitials } from '../utils/profile';

export type ProfileMarkProps = {
  name: string;
  variant: TextProps['variant'];
  iconSize: number;
};

/** Initials inside a profile circle, or a person while the name is unknown. */
export function ProfileMark({ name, variant, iconSize }: ProfileMarkProps) {
  const initials = profileInitials(name);
  if (initials === '') return <Icon name="user" size={iconSize} color={brand.forest} />;
  return (
    <Text variant={variant} color={brand.forest}>
      {initials}
    </Text>
  );
}
