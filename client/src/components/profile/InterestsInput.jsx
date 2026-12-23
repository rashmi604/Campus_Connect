import { TagInput } from './TagInput';

export function InterestsInput({ values, onChange, disabled = false }) {
  return (
    <TagInput
      id="profile-interests-input"
      label="Interests"
      singularLabel="interest"
      placeholder="e.g. Hackathons, AI/ML, Design (press Enter)"
      values={values}
      onChange={onChange}
      disabled={disabled}
      tone="violet"
      helperText="Share campus events, domains, or career areas you want to follow."
    />
  );
}
