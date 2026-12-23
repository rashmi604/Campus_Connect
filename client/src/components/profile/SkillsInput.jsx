import { TagInput } from './TagInput';

export function SkillsInput({ values, onChange, disabled = false }) {
  return (
    <TagInput
      id="profile-skills-input"
      label="Skills"
      singularLabel="skill"
      placeholder="e.g. React, Node.js, Python (press Enter)"
      values={values}
      onChange={onChange}
      disabled={disabled}
      tone="indigo"
      helperText="Press Enter or click Add to save a skill. Duplicates are automatically blocked."
    />
  );
}
