import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "common-lib";
import { useTranslation } from "react-i18next";

export function UiIcon({ name }: { name: string }) {
  return (
    <span className="ui-icon" aria-hidden="true">
      <Icon type="outlined" name={name} />
    </span>
  );
}

export function Button({
  icon,
  children,
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  children?: ReactNode;
}) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      type="button"
      {...props}
    >
      {icon && <UiIcon name={icon} />}
      {children !== undefined && (
        <span className="button-label">{children}</span>
      )}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: string;
  label: string;
}) {
  return (
    <button
      className="icon-button"
      aria-label={label}
      title={label}
      type="button"
      {...props}
    >
      <UiIcon name={icon} />
    </button>
  );
}

export function Stars({
  count,
  large = false,
}: {
  count: number;
  large?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <span
      className={`stars ${large ? "stars-large" : ""}`}
      role="img"
      aria-label={t("victory.stars", { count })}
    >
      {[1, 2, 3].map((number) => (
        <svg
          key={number}
          viewBox="0 0 32 32"
          className={number <= count ? "earned" : ""}
          aria-hidden="true"
          style={{ animationDelay: `${number * 110}ms` }}
        >
          <path d="M16 3L20 11L29 12.5L22.5 19L24 28L16 23.8L8 28L9.5 19L3 12.5L12 11Z" />
        </svg>
      ))}
    </span>
  );
}
