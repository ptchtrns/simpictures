import { ThemedLink } from '@/components/common/ThemedLink';
import WarningBlock from '@/components/common/WarningBlock';

/* Shown above entries whose information belongs to addon developers. */
const EntryWarning = () => (
  <WarningBlock variation="warning">
    <p>
      Information may be incorrect, always check with official sources. If you
      noticed a mistake, please report it by choosing &quot;Request a
      change&quot; in the More menu. If you are a developer and want changes to
      the information, please contact{' '}
      <ThemedLink isExternal href="mailto:support@simpictures.com">
        support@simpictures.com
      </ThemedLink>
      .
    </p>
  </WarningBlock>
);

export default EntryWarning;
