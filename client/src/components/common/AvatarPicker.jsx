import { AVATARS } from '@shared/game/constants.js';

export default function AvatarPicker({ value, onChange }) {
  return (
    <div className="avatar-pick" role="radiogroup" aria-label="Choose an avatar">
      {AVATARS.map((a) => (
        <button
          key={a} type="button" role="radio" aria-checked={value === a} aria-label={`Avatar ${a}`}
          className={`avatar-pick__item ${value === a ? 'is-selected' : ''}`}
          onClick={() => onChange(a)}
        >{a}</button>
      ))}
    </div>
  );
}
