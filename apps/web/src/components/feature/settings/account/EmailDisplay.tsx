import { faEnvelope } from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import FormGroup from '@/components/common/FormGroup';

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

const EmailDisplay = ({ email }: { email: string }) => {
  return (
    <FormGroup title="E-mail" className="p-4">
      <Input
        label="Your e-mail"
        icon={faEnvelope}
        type="text"
        placeholder="E-mail"
        id="email"
        name="email"
        value={maskEmail(email)}
        disabled
      />
    </FormGroup>
  );
};

export default EmailDisplay;
