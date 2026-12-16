"use client";
import { useEffect, useRef } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import {
  appearanceChoices,
  defaultAppearance,
  type Appearance,
} from "./settings";

type Key = keyof Appearance;
const labels: Record<Key, string> = {
  paper: "Paper",
  ink: "Ink",
  pattern: "Background",
  type: "Reading font",
  size: "Text size",
  spacing: "Feed spacing",
  pictures: "Feed photos",
};
const names: Partial<Record<Appearance[Key], string>> = {
  poppy: "Poppy",
  pink: "Blush",
  editorial: "Editorial",
  sans: "Sans",
  mono: "Mono",
  comfy: "Roomy",
  small: "Small",
  normal: "Medium",
  hidden: "Off",
};
const displayName = (option: Appearance[Key]) =>
  names[option] || option.charAt(0).toUpperCase() + option.slice(1);
type Props = {
  value: Appearance;
  onChange: (next: Appearance) => void;
  onSave: () => void;
  onClose: () => void;
  busy: boolean;
  error: string;
};

export default function Customizer({
  value,
  onChange,
  onSave,
  onClose,
  busy,
  error,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const original = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = original;
    };
  }, []);
  function choices(key: Key) {
    const colors = key === "paper" || key === "ink";
    const options: readonly Appearance[Key][] =
      key === "size" ? ["small", "normal", "large"] : appearanceChoices[key];
    return (
      <fieldset className={"lookGroup look-" + key} key={key} disabled={busy}>
        <legend>{labels[key]}</legend>
        <div>
          {options.map((option) => {
            const checked = value[key] === option;
            const name =
              key === "pictures" && option === "small"
                ? "Thumbnail"
                : displayName(option);
            return (
              <label
                key={option}
                data-option={option}
                className={colors ? "swatch" : "setting"}
              >
                <input
                  aria-label={name}
                  type="radio"
                  name={key}
                  value={option}
                  checked={checked}
                  onChange={() => onChange({ ...value, [key]: option })}
                />
                {colors && (
                  <span aria-hidden="true">
                    {checked && <Check size={17} />}
                  </span>
                )}
                {key === "type" && <b aria-hidden="true">Aa</b>}
                {key === "pattern" && <i aria-hidden="true" />}
                {name}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }
  return (
    <dialog
      ref={ref}
      className="lookEditor"
      aria-labelledby="look-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !busy) onClose();
      }}
    >
      <div className="lookPanel">
        <header>
          <div>
            <h2 id="look-title">Customize Factly</h2>
            <p>Only you see these changes.</p>
          </div>
          <button
            className="icon"
            aria-label="Cancel changes"
            disabled={busy}
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        <div className="lookSample" aria-label="Live preview">
          <div>
            <span>Animals</span>
            <p>Octopuses have three hearts and blue blood.</p>
            {value.pictures !== "hidden" && (
              <img src="/media/octopus.jpg" alt="" />
            )}
          </div>
        </div>
        <div className="lookOptions">
          {choices("paper")}
          {choices("ink")}
          {choices("pattern")}
          {choices("type")}
          {choices("size")}
          {choices("spacing")}
          {choices("pictures")}
        </div>
        <footer>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button
            className="resetLook"
            disabled={busy}
            onClick={() => onChange(defaultAppearance)}
          >
            <RotateCcw size={16} /> Reset
          </button>
          <button className="primary" disabled={busy} onClick={onSave}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
