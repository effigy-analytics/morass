import { useEffect, useId, useInsertionEffect, useRef, useState } from "react";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  CSSProperties,
  FieldsetHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  LabelHTMLAttributes,
  ReactElement,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import {
  abandonFocusSession,
  buildTumbleTimeHref,
  completeFocusSession,
  createFocusCompletionReceipt,
  DEFAULT_AWAY_GRACE_MS,
  DEFAULT_FOCUS_PRESETS_MINUTES,
  DEFAULT_TUMBLETIME_BASE_URL,
  formatFocusCountdown,
  getFocusSessionSnapshot,
  pauseFocusSession,
  reconcileFocusPresence,
  recordFocusInteraction,
  recordFocusVisibility,
  resumeFocusSession,
  setFocusPresenceMode,
  startFocusSession,
  type FocusCompletionReceipt,
  type FocusPresenceMode,
  type FocusSession,
} from "./focus.js";
import { cx, toneClass, type Tone } from "./utils.js";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type HeadingTag = "h1" | "h2" | "h3" | "h4";

function mergeAriaIds(
  ...values: Array<string | undefined>
): string | undefined {
  const ids = values.flatMap(
    (value) => value?.split(/\s+/).filter(Boolean) ?? [],
  );
  return ids.length > 0 ? [...new Set(ids)].join(" ") : undefined;
}

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  variant?: ButtonVariant;
}

export function Button({
  children,
  className,
  icon,
  type = "button",
  variant = "secondary",
  ...props
}: ButtonProps): ReactElement {
  return (
    <button
      className={cx("m-button", `m-button--${variant}`, className)}
      type={type}
      {...props}
    >
      {icon ? <span className="m-button__icon">{icon}</span> : null}
      {children ? <span className="m-button__label">{children}</span> : null}
    </button>
  );
}

export type ButtonLinkRenderProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode;
  className: string;
};

export interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  icon?: ReactNode;
  /** Optional custom link renderer for client-side routers (e.g. React Router Link). */
  render?: (props: ButtonLinkRenderProps) => ReactElement;
  variant?: ButtonVariant;
}

export function ButtonLink({
  children,
  className,
  icon,
  render,
  variant = "secondary",
  ...props
}: ButtonLinkProps): ReactElement {
  const mergedClassName = cx("m-button", `m-button--${variant}`, className);
  const content = (
    <>
      {icon ? <span className="m-button__icon">{icon}</span> : null}
      {children ? <span className="m-button__label">{children}</span> : null}
    </>
  );
  if (render) {
    return render({ ...props, children: content, className: mergedClassName });
  }
  return (
    <a className={mergedClassName} {...props}>
      {content}
    </a>
  );
}

export type SurfaceTone = "default" | "accent" | "well";

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  actions?: ReactNode;
  eyebrow?: ReactNode;
  footer?: ReactNode;
  /** Remove the body's internal padding (for flush content like tables). */
  noPadding?: boolean;
  /** Descriptive text shown under the title. */
  subtitle?: ReactNode;
  title?: ReactNode;
  /** Semantic heading element for `title`. Defaults to `"h2"`. */
  titleAs?: HeadingTag;
  /** Surface elevation/accent treatment. Defaults to `"default"`. */
  tone?: SurfaceTone;
}

export function Card({
  actions,
  children,
  className,
  eyebrow,
  footer,
  noPadding,
  subtitle,
  title,
  titleAs: TitleTag = "h2",
  tone = "default",
  ...props
}: CardProps): ReactElement {
  return (
    <section
      className={cx(
        "m-card",
        tone !== "default" && `m-card--${tone}`,
        className,
      )}
      {...props}
    >
      {eyebrow || title || subtitle || actions ? (
        <header className="m-card__header">
          <div>
            {eyebrow ? <p className="m-eyebrow">{eyebrow}</p> : null}
            {title ? (
              <TitleTag className="m-card__title">{title}</TitleTag>
            ) : null}
            {subtitle ? <p className="m-card__subtitle">{subtitle}</p> : null}
          </div>
          {actions ? <div className="m-card__actions">{actions}</div> : null}
        </header>
      ) : null}
      {children ? (
        <div className={cx("m-card__body", noPadding && "m-card__body--flush")}>
          {children}
        </div>
      ) : null}
      {footer ? <footer className="m-card__footer">{footer}</footer> : null}
    </section>
  );
}

export interface SeamGridProps extends HTMLAttributes<HTMLDivElement> {
  /** Desktop column count. Defaults to 2. Collapses to 1 column at <=820px. */
  columns?: number;
  /** Join cells edge-to-edge along shared 1px hairlines inside a single frame. */
  flush?: boolean;
}

/**
 * Architectural layout grid that respects the active Design Family's seam spacing
 * (joined seams in `carpenter`, spaced panels in `mineral`/`playbill`/`neo`, or
 * explicitly joined via `flush`).
 */
export function SeamGrid({
  children,
  className,
  columns,
  flush = false,
  style,
  ...props
}: SeamGridProps): ReactElement {
  const mergedStyle: CSSProperties | undefined =
    columns !== undefined
      ? ({ ...style, "--m-seam-columns": String(columns) } as CSSProperties)
      : style;
  return (
    <div
      className={cx("m-seam-grid", flush && "m-seam-grid--flush", className)}
      style={mergedStyle}
      {...props}
    >
      {children}
    </div>
  );
}

export interface SeamCellProps extends HTMLAttributes<HTMLDivElement> {
  tone?: SurfaceTone;
}

export function SeamCell({
  children,
  className,
  tone = "default",
  ...props
}: SeamCellProps): ReactElement {
  return (
    <div
      className={cx(
        "m-seam-cell",
        tone !== "default" && `m-seam-cell--${tone}`,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface AppFrameProps {
  children: ReactNode;
  header?: ReactNode;
  /** Optional consumer class for a full-width header content wrapper. */
  headerInnerClassName?: string;
  /** Optional maximum width (e.g. `"72rem"` or `"1080px"`) for centered main/header content. */
  maxWidth?: string;
  nav?: ReactNode;
  /** Optional consumer class for the responsive navigation landmark. */
  navClassName?: string;
  /** Accessible name for the responsive navigation landmark. */
  navLabel?: string;
  sidebar?: ReactNode;
  /** Collapse the desktop sidebar rail to compact icon width (`76px`). */
  sidebarCollapsed?: boolean;
}

export function AppFrame({
  children,
  header,
  headerInnerClassName,
  maxWidth,
  nav,
  navClassName,
  navLabel,
  sidebar,
  sidebarCollapsed = false,
}: AppFrameProps): ReactElement {
  const frameStyle: CSSProperties | undefined = maxWidth
    ? ({ "--m-frame-max-width": maxWidth } as CSSProperties)
    : undefined;
  const wrapHeaderInner = Boolean(headerInnerClassName || maxWidth);

  return (
    <div
      className={cx(
        "m-app-frame",
        Boolean(sidebar) && "m-app-frame--sidebar",
        Boolean(sidebar) &&
          sidebarCollapsed &&
          "m-app-frame--sidebar-collapsed",
      )}
      style={frameStyle}
    >
      {sidebar ? (
        <aside className="m-app-frame__sidebar">{sidebar}</aside>
      ) : null}
      <div className="m-app-frame__main">
        {header ? (
          <header className="m-app-frame__header">
            {wrapHeaderInner ? (
              <div
                className={cx(
                  "m-app-frame__header-inner",
                  headerInnerClassName,
                )}
              >
                {header}
              </div>
            ) : (
              header
            )}
          </header>
        ) : null}
        <main className="m-app-frame__content">
          {maxWidth ? (
            <div className="m-app-frame__content-inner">{children}</div>
          ) : (
            children
          )}
        </main>
        {nav ? (
          <nav
            aria-label={navLabel}
            className={cx("m-app-frame__nav", navClassName)}
          >
            {nav}
          </nav>
        ) : null}
      </div>
    </div>
  );
}

const HIDDEN_ENVIRONMENTS = new Set(["", "prod", "production"]);

export interface ShellLayoutProps {
  /** Header-right actions (e.g. ThemeToggle, user menu). */
  actions?: ReactNode;
  /** Brand / app name shown at the header start. */
  appName: ReactNode;
  children: ReactNode;
  /** Environment name; shown as a warning StatusPill unless prod/empty. */
  environment?: string;
  /** Optional consumer class for a full-width, alignable header inner. */
  headerInnerClassName?: string;
  /** Optional maximum width for centered header and main content. */
  maxWidth?: string;
  /** Compact primary navigation shown by AppFrame at responsive widths. */
  mobileNav?: ReactNode;
  /** Optional consumer class for the responsive navigation landmark. */
  mobileNavClassName?: string;
  /** Accessible name for the responsive navigation landmark. */
  mobileNavLabel?: string;
  /** Primary navigation — pass your router's links (e.g. `NavLink`). */
  nav?: ReactNode;
  /** Optional consumer class for the header navigation landmark. */
  navClassName?: string;
}

/**
 * Opinionated Effigy app shell: header (brand, environment pill, nav, actions)
 * over an AppFrame. Apps supply their own router links via `nav`.
 */
export function ShellLayout({
  actions,
  appName,
  children,
  environment,
  headerInnerClassName,
  maxWidth,
  mobileNav,
  mobileNavClassName,
  mobileNavLabel = "Primary",
  nav,
  navClassName,
}: ShellLayoutProps): ReactElement {
  const showEnvironment =
    environment !== undefined && !HIDDEN_ENVIRONMENTS.has(environment);
  const header = (
    <>
      <span className="m-shell__brand">{appName}</span>
      {showEnvironment ? (
        <StatusPill className="m-shell__env" tone="warning">
          {environment}
        </StatusPill>
      ) : null}
      {nav ? (
        <nav className={cx("m-shell__nav", navClassName)}>{nav}</nav>
      ) : null}
      {actions ? <div className="m-shell__actions">{actions}</div> : null}
    </>
  );
  return (
    <AppFrame
      header={header}
      headerInnerClassName={headerInnerClassName}
      maxWidth={maxWidth}
      nav={mobileNav}
      navClassName={mobileNavClassName}
      navLabel={mobileNavLabel}
    >
      {children}
    </AppFrame>
  );
}

export interface HeroProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  actions?: ReactNode;
  eyebrow?: ReactNode;
  lede?: ReactNode;
  title: ReactNode;
}

export function Hero({
  actions,
  children,
  className,
  eyebrow,
  lede,
  title,
  ...props
}: HeroProps): ReactElement {
  return (
    <section className={cx("m-hero", className)} {...props}>
      {eyebrow ? <p className="m-eyebrow">{eyebrow}</p> : null}
      <h1 className="m-hero__title">{title}</h1>
      {lede ? <p className="m-hero__lede">{lede}</p> : null}
      {actions ? <div className="m-hero__actions">{actions}</div> : null}
      {children}
    </section>
  );
}

export interface PageHeaderProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "title"
> {
  actions?: ReactNode;
  breadcrumbs?: ReactNode;
  subtitle?: ReactNode;
  title: ReactNode;
  /** Heading element for `title`. Defaults to `"h1"`. */
  titleAs?: HeadingTag;
}

export function PageHeader({
  actions,
  breadcrumbs,
  className,
  subtitle,
  title,
  titleAs: TitleTag = "h1",
  ...props
}: PageHeaderProps): ReactElement {
  return (
    <header className={cx("m-page-header", className)} {...props}>
      <div className="m-page-header__main">
        {breadcrumbs ? (
          <div className="m-page-header__breadcrumbs">{breadcrumbs}</div>
        ) : null}
        <TitleTag className="m-page-header__title">{title}</TitleTag>
        {subtitle ? (
          <p className="m-page-header__subtitle">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="m-page-header__actions">{actions}</div> : null}
    </header>
  );
}

export interface EmptyStateProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "title"
> {
  action?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  title: ReactNode;
  /** Heading element for `title`. Defaults to `"h3"`. */
  titleAs?: HeadingTag;
}

export function EmptyState({
  action,
  className,
  description,
  icon,
  title,
  titleAs: TitleTag = "h3",
  ...props
}: EmptyStateProps): ReactElement {
  return (
    <div className={cx("m-empty-state", className)} {...props}>
      {icon ? <div className="m-empty-state__icon">{icon}</div> : null}
      <TitleTag className="m-empty-state__title">{title}</TitleTag>
      {description ? (
        <p className="m-empty-state__description">{description}</p>
      ) : null}
      {action ? <div className="m-empty-state__action">{action}</div> : null}
    </div>
  );
}

export interface NotFoundProps {
  action?: ReactNode;
  heading?: string;
  message?: string;
  /** Optional custom link renderer for the default "/" home link. */
  renderHomeLink?: (props: {
    children: ReactNode;
    className: string;
    href: string;
  }) => ReactElement;
}

export function NotFound({
  action,
  heading = "Page Not Found",
  message = "The page you're looking for doesn't exist or has been moved.",
  renderHomeLink,
}: NotFoundProps): ReactElement {
  const defaultLinkProps = {
    children: "Return home",
    className: "m-not-found__home",
    href: "/",
  };
  return (
    <div className="m-not-found" role="status">
      <h1 className="m-not-found__heading">{heading}</h1>
      <p className="m-not-found__message">{message}</p>
      <div className="m-not-found__action">
        {action ??
          (renderHomeLink ? (
            renderHomeLink(defaultLinkProps)
          ) : (
            <a
              className={defaultLinkProps.className}
              href={defaultLinkProps.href}
            >
              {defaultLinkProps.children}
            </a>
          ))}
      </div>
    </div>
  );
}

export interface PageSectionProps extends HTMLAttributes<HTMLElement> {
  label?: ReactNode;
}

export function PageSection({
  children,
  className,
  label,
  ...props
}: PageSectionProps): ReactElement {
  return (
    <section className={cx("m-page-section", className)} {...props}>
      {label ? <p className="m-eyebrow">{label}</p> : null}
      {children}
    </section>
  );
}

export interface FieldProps {
  error?: ReactNode;
  helpText?: ReactNode;
  label: ReactNode;
  labelProps?: LabelHTMLAttributes<HTMLLabelElement>;
}

export interface TextFieldProps
  extends InputHTMLAttributes<HTMLInputElement>, FieldProps {}

export function TextField({
  error,
  helpText,
  label,
  labelProps,
  ...props
}: TextFieldProps): ReactElement {
  const generatedId = useId();
  const controlId = props.id ?? labelProps?.htmlFor ?? `m-field-${generatedId}`;
  const helpId = helpText ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  return (
    <div className="m-field">
      <label
        {...labelProps}
        className={cx("m-field__label", labelProps?.className)}
        htmlFor={controlId}
      >
        {label}
      </label>
      <input
        {...props}
        aria-describedby={mergeAriaIds(
          props["aria-describedby"],
          helpId,
          errorId,
        )}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={cx("m-input", props.className)}
        id={controlId}
      />
      {helpText ? (
        <span className="m-field__help" id={helpId}>
          {helpText}
        </span>
      ) : null}
      {error ? (
        <span className="m-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export interface TextareaFieldProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldProps {}

export function TextareaField({
  error,
  helpText,
  label,
  labelProps,
  ...props
}: TextareaFieldProps): ReactElement {
  const generatedId = useId();
  const controlId = props.id ?? labelProps?.htmlFor ?? `m-field-${generatedId}`;
  const helpId = helpText ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  return (
    <div className="m-field">
      <label
        {...labelProps}
        className={cx("m-field__label", labelProps?.className)}
        htmlFor={controlId}
      >
        {label}
      </label>
      <textarea
        {...props}
        aria-describedby={mergeAriaIds(
          props["aria-describedby"],
          helpId,
          errorId,
        )}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={cx("m-input", "m-input--textarea", props.className)}
        id={controlId}
      />
      {helpText ? (
        <span className="m-field__help" id={helpId}>
          {helpText}
        </span>
      ) : null}
      {error ? (
        <span className="m-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export type CopyFieldStatus = "idle" | "copied" | "denied";

export interface CopyFieldProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onCopy"
> {
  /** Visible label for the read-only value. */
  label: ReactNode;
  /** The text shown in the field and written to the clipboard. */
  value: string;
  /** Button text before copying. Defaults to "Copy". */
  copyLabel?: string;
  /** Button and status text after a successful copy. Defaults to "Copied". */
  copiedLabel?: string;
  /**
   * Status text shown when the clipboard is unavailable or refuses the write.
   * Defaults to manual-copy instructions.
   */
  deniedLabel?: string;
  /** Milliseconds before the copied state resets. Defaults to 2000. */
  resetDelay?: number;
  /** Called after each attempt with its outcome. */
  onCopyResult?: (status: "copied" | "denied") => void;
}

/**
 * A read-only, selectable value with a copy button. Success and failure are
 * both explicit: a polite live region announces "copied", and when the
 * Clipboard API is missing or rejects, the value is selected and the status
 * explains how to copy it manually.
 */
export function CopyField({
  className,
  copiedLabel = "Copied",
  copyLabel = "Copy",
  deniedLabel = "Copy was blocked. The value is selected; press Ctrl+C or Cmd+C to copy it.",
  label,
  onCopyResult,
  resetDelay = 2000,
  value,
  ...props
}: CopyFieldProps): ReactElement {
  const generatedId = useId();
  const inputId = `m-copy-field-${generatedId}`;
  const statusId = `${inputId}-status`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<CopyFieldStatus>("idle");

  useEffect(() => {
    setStatus("idle");
  }, [value]);

  useEffect(() => {
    if (status !== "copied") {
      return undefined;
    }
    const timer = setTimeout(() => setStatus("idle"), resetDelay);
    return () => clearTimeout(timer);
  }, [status, resetDelay]);

  async function copy(): Promise<void> {
    let next: "copied" | "denied" = "denied";
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        next = "copied";
      }
    } catch {
      next = "denied";
    }
    if (next === "denied") {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
    setStatus(next);
    onCopyResult?.(next);
  }

  const statusText =
    status === "copied" ? copiedLabel : status === "denied" ? deniedLabel : "";

  return (
    <div
      {...props}
      className={cx(
        "m-field",
        "m-copy-field",
        status !== "idle" && `m-copy-field--${status}`,
        className,
      )}
    >
      <label className="m-field__label" htmlFor={inputId}>
        {label}
      </label>
      <div className="m-copy-field__row">
        <input
          aria-describedby={statusId}
          className="m-input m-copy-field__input"
          id={inputId}
          readOnly
          ref={inputRef}
          type="text"
          value={value}
        />
        <Button onClick={() => void copy()}>
          {status === "copied" ? copiedLabel : copyLabel}
        </Button>
      </div>
      <span
        aria-live="polite"
        className={cx(
          "m-field__help",
          "m-copy-field__status",
          status === "denied" && "m-copy-field__status--denied",
        )}
        id={statusId}
        role="status"
      >
        {statusText}
      </span>
    </div>
  );
}

export interface SelectFieldProps
  extends SelectHTMLAttributes<HTMLSelectElement>, FieldProps {}

export function SelectField({
  children,
  error,
  helpText,
  label,
  labelProps,
  ...props
}: SelectFieldProps): ReactElement {
  const generatedId = useId();
  const controlId = props.id ?? labelProps?.htmlFor ?? `m-field-${generatedId}`;
  const helpId = helpText ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;

  return (
    <div className="m-field">
      <label
        {...labelProps}
        className={cx("m-field__label", labelProps?.className)}
        htmlFor={controlId}
      >
        {label}
      </label>
      <select
        {...props}
        aria-describedby={mergeAriaIds(
          props["aria-describedby"],
          helpId,
          errorId,
        )}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={cx("m-input", "m-input--select", props.className)}
        id={controlId}
      >
        {children}
      </select>
      {helpText ? (
        <span className="m-field__help" id={helpId}>
          {helpText}
        </span>
      ) : null}
      {error ? (
        <span className="m-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
    </div>
  );
}

export interface ChoiceGroupProps extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  error?: ReactNode;
  helpText?: ReactNode;
  legend: ReactNode;
}

export function ChoiceGroup({
  children,
  className,
  error,
  helpText,
  legend,
  ...props
}: ChoiceGroupProps): ReactElement {
  const generatedId = useId();
  const groupId = props.id ?? `m-choice-group-${generatedId}`;
  const helpId = helpText ? `${groupId}-help` : undefined;
  const errorId = error ? `${groupId}-error` : undefined;

  return (
    <fieldset
      {...props}
      aria-describedby={mergeAriaIds(
        props["aria-describedby"],
        helpId,
        errorId,
      )}
      aria-invalid={error ? true : props["aria-invalid"]}
      className={cx("m-choice-group", className)}
      id={groupId}
    >
      <legend className="m-choice-group__legend">{legend}</legend>
      <div className="m-choice-group__items">{children}</div>
      {helpText ? (
        <span className="m-field__help" id={helpId}>
          {helpText}
        </span>
      ) : null}
      {error ? (
        <span className="m-field__error" id={errorId}>
          {error}
        </span>
      ) : null}
    </fieldset>
  );
}

export interface ChoiceCardProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  badge?: ReactNode;
  description?: ReactNode;
  label: ReactNode;
  type?: "radio" | "checkbox";
}

export function ChoiceCard({
  badge,
  className,
  description,
  label,
  type = "radio",
  ...props
}: ChoiceCardProps): ReactElement {
  const generatedId = useId();
  const inputId = props.id ?? `m-choice-${generatedId}`;
  const labelId = `${inputId}-label`;
  const descId = description ? `${inputId}-desc` : undefined;

  return (
    <label
      className={cx(
        "m-choice-card",
        Boolean(props.checked) && "m-choice-card--checked",
        Boolean(props.disabled) && "m-choice-card--disabled",
        className,
      )}
      htmlFor={inputId}
    >
      <input
        {...props}
        aria-describedby={mergeAriaIds(props["aria-describedby"], descId)}
        aria-labelledby={props["aria-labelledby"] ?? labelId}
        className="m-choice-card__control"
        id={inputId}
        type={type}
      />
      <span className="m-choice-card__content">
        <span className="m-choice-card__label" id={labelId}>
          {label}
        </span>
        {description ? (
          <span className="m-choice-card__description" id={descId}>
            {description}
          </span>
        ) : null}
      </span>
      {badge ? <span className="m-choice-card__badge">{badge}</span> : null}
    </label>
  );
}

export interface StatusPillProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone?: Tone;
}

export function StatusPill({
  children,
  className,
  tone = "neutral",
  ...props
}: StatusPillProps): ReactElement {
  return (
    <span
      className={cx(toneClass("m-status-pill", tone), className)}
      {...props}
    >
      {children}
    </span>
  );
}

export type NoticeLive = "off" | "polite" | "assertive";

export interface NoticeProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  actions?: ReactNode;
  live?: NoticeLive;
  title?: ReactNode;
  tone?: Tone;
}

export function Notice({
  actions,
  children,
  className,
  live = "off",
  role,
  title,
  tone = "neutral",
  ...props
}: NoticeProps): ReactElement {
  const resolvedRole =
    role ??
    (live === "assertive" ? "alert" : live === "polite" ? "status" : undefined);

  return (
    <div
      {...props}
      className={cx(toneClass("m-notice", tone), className)}
      role={resolvedRole}
    >
      <div className="m-notice__content">
        {title ? <p className="m-notice__title">{title}</p> : null}
        {children ? <div className="m-notice__body">{children}</div> : null}
      </div>
      {actions ? <div className="m-notice__actions">{actions}</div> : null}
    </div>
  );
}

export interface MetricProps extends HTMLAttributes<HTMLDivElement> {
  /** Render horizontally with an optional family-driven dotted print leader line. */
  inline?: boolean;
  label: ReactNode;
  value: ReactNode;
}

export function Metric({
  className,
  inline = false,
  label,
  value,
  ...props
}: MetricProps): ReactElement {
  return (
    <div
      className={cx("m-metric", inline && "m-metric--inline", className)}
      {...props}
    >
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

interface TabsBaseProps<TValue extends string> {
  "aria-label": string;
  className?: string;
  onValueChange: (value: TValue) => void;
  tabs: Array<{ label: ReactNode; value: TValue }>;
  value: TValue;
}

export type TabsProps<TValue extends string> = TabsBaseProps<TValue> &
  (
    | {
        /** A linked tablist and active tabpanel. */
        children: ReactNode;
        mode: "tabs";
      }
    | {
        /** Filter-like selection buttons that control consumer-owned content. */
        children?: never;
        mode: "selection";
      }
  );

export function Tabs<TValue extends string>({
  "aria-label": ariaLabel,
  children,
  className,
  mode,
  onValueChange,
  tabs,
  value,
}: TabsProps<TValue>): ReactElement {
  const generatedId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = tabs.findIndex((tab) => tab.value === value);
  const activeIndex =
    selectedIndex >= 0 ? selectedIndex : tabs.length > 0 ? 0 : -1;
  const hasPanel = mode === "tabs";
  const panelId = `m-tabs-${generatedId}-panel`;
  const tabId = (index: number) => `m-tabs-${generatedId}-tab-${index}`;

  const select = (index: number) => {
    tabRefs.current[index]?.focus();
    onValueChange(tabs[index].value);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (tabs.length === 0) {
      return;
    }
    let target: number | null = null;
    if (event.key === "ArrowRight") {
      target = (activeIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      target = (activeIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      target = 0;
    } else if (event.key === "End") {
      target = tabs.length - 1;
    }
    if (target !== null) {
      event.preventDefault();
      select(target);
    }
  };

  return (
    <>
      <div
        aria-label={ariaLabel}
        className={cx("m-tabs", className)}
        role={hasPanel ? "tablist" : "group"}
      >
        {tabs.map((tab, index) => {
          const isActive = hasPanel
            ? index === activeIndex
            : tab.value === value;
          return (
            <button
              aria-controls={hasPanel && activeIndex >= 0 ? panelId : undefined}
              aria-pressed={hasPanel ? undefined : isActive}
              aria-selected={hasPanel ? isActive : undefined}
              className={cx("m-tabs__tab", isActive && "m-tabs__tab--active")}
              id={hasPanel ? tabId(index) : undefined}
              key={tab.value}
              onClick={() => onValueChange(tab.value)}
              onKeyDown={handleKeyDown}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              role={hasPanel ? "tab" : undefined}
              tabIndex={index === activeIndex ? 0 : -1}
              type="button"
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {hasPanel && activeIndex >= 0 ? (
        <div
          aria-labelledby={tabId(activeIndex)}
          className="m-tabs__panel"
          id={panelId}
          role="tabpanel"
          tabIndex={0}
        >
          {children}
        </div>
      ) : null}
    </>
  );
}

export interface ProgressStepsProps {
  current: number;
  steps: string[];
}

export function ProgressSteps({
  current,
  steps,
}: ProgressStepsProps): ReactElement {
  return (
    <ol aria-label="Progress" className="m-progress">
      {steps.map((step, index) => (
        <li
          aria-current={index === current ? "step" : undefined}
          className={cx(
            "m-progress__step",
            index <= current && "m-progress__step--active",
          )}
          key={step}
        >
          <span>{index + 1}</span>
          <strong>{step}</strong>
        </li>
      ))}
    </ol>
  );
}

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  label: ReactNode;
  max?: number;
  value: number;
  valueLabel?: ReactNode;
}

export function ProgressBar({
  className,
  label,
  max = 100,
  value,
  valueLabel,
  ...props
}: ProgressBarProps): ReactElement {
  const generatedId = useId();
  const labelId = `m-progress-bar-${generatedId}`;
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percentage = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cx("m-progress-bar", className)} {...props}>
      <div className="m-progress-bar__header">
        <span className="m-progress-bar__label" id={labelId}>
          {label}
        </span>
        <span className="m-progress-bar__value">
          {valueLabel ?? `${percentage}%`}
        </span>
      </div>
      <div
        aria-labelledby={labelId}
        aria-valuemax={safeMax}
        aria-valuemin={0}
        aria-valuenow={clamped}
        className="m-progress-bar__track"
        role="progressbar"
      >
        <div
          className="m-progress-bar__fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export type SkeletonProps = HTMLAttributes<HTMLSpanElement>;

export function Skeleton({ className, ...props }: SkeletonProps): ReactElement {
  return (
    <span
      aria-hidden="true"
      className={cx("m-skeleton", className)}
      {...props}
    />
  );
}

export type ThemePreference = "system" | "light" | "dark";

const THEME_LABELS: Record<ThemePreference, string> = {
  dark: "Dark",
  light: "Light",
  system: "System",
};

/**
 * Applies a Morass color-mode preference to the target root element (`<html>`
 * by default). `"system"` sets `data-m-theme="system"` so OS preference
 * governs while remaining explicit in the DOM.
 */
export function applyThemePreference(
  preference: ThemePreference,
  target?: HTMLElement | null,
): void {
  const element =
    target ??
    (typeof document !== "undefined" ? document.documentElement : null);
  if (!element) {
    return;
  }
  element.dataset.mTheme = preference;
}

function readInitialPreference(
  defaultPreference: ThemePreference,
  storageKey?: string,
): ThemePreference {
  if (storageKey && typeof window !== "undefined") {
    try {
      const stored = window.localStorage?.getItem?.(storageKey);
      if (stored === "light" || stored === "dark" || stored === "system") {
        return stored;
      }
    } catch {
      // Storage may be blocked in private/sandboxed contexts.
    }
  }
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.mTheme;
    if (attr === "light" || attr === "dark" || attr === "system") {
      return attr;
    }
  }
  return defaultPreference;
}

export interface ThemeToggleProps {
  "aria-label"?: string;
  className?: string;
  /**
   * Fallback preference when neither storage nor `<html data-m-theme>` pins one.
   * Defaults to `"system"`; pass `"light"` for light-first applications.
   */
  defaultPreference?: ThemePreference;
  /** Selectable modes shown in the control. Defaults to `["light", "dark", "system"]`. */
  modes?: readonly ThemePreference[];
  onValueChange?: (preference: ThemePreference) => void;
  /** Optional localStorage key used to persist user selection. */
  storageKey?: string;
  /** Optional target subtree element instead of `document.documentElement`. */
  target?: HTMLElement | null;
  value?: ThemePreference;
}

export function ThemeToggle({
  "aria-label": ariaLabel = "Color theme",
  className,
  defaultPreference = "system",
  modes = ["light", "dark", "system"],
  onValueChange,
  storageKey,
  target,
  value,
}: ThemeToggleProps): ReactElement {
  const [internal, setInternal] = useState<ThemePreference>(() =>
    readInitialPreference(defaultPreference, storageKey),
  );
  const current = value ?? internal;

  const handleChange = (next: ThemePreference) => {
    if (value === undefined) {
      setInternal(next);
    }
    applyThemePreference(next, target);
    if (storageKey && typeof window !== "undefined") {
      try {
        window.localStorage?.setItem?.(storageKey, next);
      } catch {
        // Ignore storage errors; the live DOM update still succeeds.
      }
    }
    onValueChange?.(next);
  };

  return (
    <Tabs
      aria-label={ariaLabel}
      className={className}
      mode="selection"
      onValueChange={handleChange}
      tabs={modes.map((mode) => ({ label: THEME_LABELS[mode], value: mode }))}
      value={current}
    />
  );
}

const INERT_SKIP_TAGS = new Set(["SCRIPT", "STYLE", "LINK", "META"]);

function isolateBackground(modalElement: HTMLElement): () => void {
  const restoredInert: HTMLElement[] = [];
  let branch: HTMLElement | null = modalElement;

  while (branch && branch !== document.body && branch.parentElement) {
    const parent: HTMLElement = branch.parentElement;
    for (const sibling of Array.from(parent.children)) {
      if (
        sibling !== branch &&
        sibling instanceof HTMLElement &&
        !INERT_SKIP_TAGS.has(sibling.tagName) &&
        !sibling.inert
      ) {
        sibling.inert = true;
        restoredInert.push(sibling);
      }
    }
    branch = parent;
  }

  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";

  return () => {
    for (const element of restoredInert) {
      element.inert = false;
      element.removeAttribute("inert");
    }
    document.body.style.overflow = previousOverflow;
  };
}

export interface ModalProps {
  actions?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: ReactNode;
}

export function Modal({
  actions,
  children,
  onClose,
  open,
  title,
}: ModalProps): ReactElement | null {
  const titleId = `m-modal-title-${useId()}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useInsertionEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const restoreBackground = rootRef.current
      ? isolateBackground(rootRef.current)
      : undefined;

    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!(active instanceof Node) || !panel.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      restoreBackground?.();
      previous?.focus();
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="m-modal" ref={rootRef} role="presentation">
      <div className="m-modal__backdrop" onClick={onClose} />
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className="m-modal__panel"
        ref={panelRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="m-modal__header">
          <h2 id={titleId}>{title}</h2>
          <Button aria-label="Close modal" onClick={onClose} variant="ghost">
            Close
          </Button>
        </header>
        <div className="m-modal__body">{children}</div>
        {actions ? (
          <footer className="m-modal__actions">{actions}</footer>
        ) : null}
      </section>
    </div>
  );
}

export interface FocusSprintProps extends Omit<
  HTMLAttributes<HTMLElement>,
  "title"
> {
  awayGraceMs?: number;
  defaultMinutes?: number;
  defaultPresenceMode?: FocusPresenceMode;
  eyebrow?: ReactNode;
  intent?: string;
  onComplete?: (receipt: FocusCompletionReceipt) => void;
  presetsMinutes?: readonly number[];
  sourceApp?: string;
  storageKey?: string;
  subtitle?: ReactNode;
  syncDocumentTitle?: boolean;
  title?: ReactNode;
  tumbleTimeBaseUrl?: string | null;
}

interface StoredFocusState {
  activeSession?: FocusSession | null;
  lastReceipt?: FocusCompletionReceipt | null;
}

function getSafeLocalStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const descriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
    if (descriptor?.get && !("value" in descriptor)) {
      const storage = window.localStorage as Storage | undefined;
      return storage && typeof storage.getItem === "function" ? storage : null;
    }
    const storage = window.localStorage as Storage | undefined;
    return storage && typeof storage.getItem === "function" ? storage : null;
  } catch {
    return null;
  }
}

function readStoredFocusState(storageKey?: string): StoredFocusState {
  if (!storageKey) {
    return {};
  }
  try {
    const storage = getSafeLocalStorage();
    const raw = storage?.getItem(storageKey);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as StoredFocusState;
    if (!parsed || typeof parsed !== "object") {
      return {};
    }
    const active =
      parsed.activeSession &&
      typeof parsed.activeSession === "object" &&
      typeof parsed.activeSession.id === "string" &&
      typeof parsed.activeSession.startedAt === "number" &&
      typeof parsed.activeSession.plannedDurationMs === "number" &&
      (parsed.activeSession.status === "running" ||
        parsed.activeSession.status === "paused")
        ? parsed.activeSession
        : null;
    const receipt =
      parsed.lastReceipt &&
      typeof parsed.lastReceipt === "object" &&
      typeof parsed.lastReceipt.id === "string" &&
      typeof parsed.lastReceipt.completedAt === "number"
        ? parsed.lastReceipt
        : null;
    return { activeSession: active, lastReceipt: receipt };
  } catch {
    return {};
  }
}

function writeStoredFocusState(
  storageKey: string | undefined,
  state: StoredFocusState,
): void {
  if (!storageKey) {
    return;
  }
  try {
    getSafeLocalStorage()?.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
}

function createFocusId(now: number): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `focus-${now.toString(36)}`;
}

export function FocusSprint({
  awayGraceMs = DEFAULT_AWAY_GRACE_MS,
  className,
  defaultMinutes = 15,
  defaultPresenceMode = "auto-pause",
  eyebrow = "Focus sprint",
  intent,
  onComplete,
  presetsMinutes = DEFAULT_FOCUS_PRESETS_MINUTES,
  sourceApp,
  storageKey,
  subtitle,
  syncDocumentTitle = true,
  title = "Maintenance session",
  tumbleTimeBaseUrl = DEFAULT_TUMBLETIME_BASE_URL,
  ...props
}: FocusSprintProps): ReactElement {
  const headingId = `m-focus-sprint-${useId()}`;
  const safePresets =
    presetsMinutes.length > 0 ? presetsMinutes : DEFAULT_FOCUS_PRESETS_MINUTES;
  const initialMinutes = safePresets.includes(defaultMinutes)
    ? defaultMinutes
    : (safePresets[0] ?? 15);

  const [selectedMinutes, setSelectedMinutes] =
    useState<number>(initialMinutes);
  const [presenceMode, setPresenceMode] =
    useState<FocusPresenceMode>(defaultPresenceMode);
  const [session, setSession] = useState<FocusSession | null>(
    () => readStoredFocusState(storageKey).activeSession ?? null,
  );
  const [lastReceipt, setLastReceipt] = useState<FocusCompletionReceipt | null>(
    () => readStoredFocusState(storageKey).lastReceipt ?? null,
  );
  const [justCompleted, setJustCompleted] =
    useState<FocusCompletionReceipt | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const onCompleteRef = useRef(onComplete);
  useInsertionEffect(() => {
    onCompleteRef.current = onComplete;
  });

  const resolvedIntent =
    intent ?? (typeof title === "string" ? title : "Maintenance session");

  useEffect(() => {
    writeStoredFocusState(storageKey, {
      activeSession: session,
      lastReceipt,
    });
  }, [storageKey, session, lastReceipt]);

  useEffect(() => {
    if (!session) {
      return undefined;
    }
    const tick = () => {
      const timestamp = Date.now();
      setNow(timestamp);
      setSession((current) => {
        if (!current) {
          return null;
        }
        const reconciled = reconcileFocusPresence(current, timestamp);
        const snap = getFocusSessionSnapshot(reconciled, timestamp);
        if (snap.isReadyToComplete) {
          const completed = completeFocusSession(reconciled, timestamp);
          const receipt = createFocusCompletionReceipt(completed);
          setLastReceipt(receipt);
          setJustCompleted(receipt);
          onCompleteRef.current?.(receipt);
          return null;
        }
        return reconciled;
      });
    };
    const intervalId = window.setInterval(tick, 1_000);
    return () => window.clearInterval(intervalId);
  }, [session]);

  useEffect(() => {
    if (!session || typeof document === "undefined") {
      return undefined;
    }
    const handleVisibilityChange = () => {
      const timestamp = Date.now();
      const visible = document.visibilityState !== "hidden";
      setNow(timestamp);
      setSession((current) =>
        current ? recordFocusVisibility(current, visible, timestamp) : null,
      );
    };
    let lastInteraction = 0;
    const handleInteraction = () => {
      const timestamp = Date.now();
      if (timestamp - lastInteraction < 5_000) {
        return;
      }
      lastInteraction = timestamp;
      setSession((current) =>
        current ? recordFocusInteraction(current, timestamp) : null,
      );
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pointerdown", handleInteraction, {
      passive: true,
    });
    window.addEventListener("keydown", handleInteraction);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointerdown", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
    };
  }, [session]);

  const baseTitleRef = useRef<string | null>(null);
  const snapshot = session ? getFocusSessionSnapshot(session, now) : null;
  const countdownText = snapshot
    ? formatFocusCountdown(snapshot.remainingMs)
    : null;

  useEffect(() => {
    if (!syncDocumentTitle || typeof document === "undefined") {
      return undefined;
    }
    if (!session || !countdownText) {
      if (baseTitleRef.current !== null) {
        document.title = baseTitleRef.current;
        baseTitleRef.current = null;
      }
      return undefined;
    }
    if (baseTitleRef.current === null) {
      baseTitleRef.current = document.title;
    }
    const prefix =
      session.status === "paused" ? `Paused (${countdownText})` : countdownText;
    document.title = baseTitleRef.current
      ? `${prefix} · ${baseTitleRef.current}`
      : prefix;
    return undefined;
  }, [syncDocumentTitle, session, countdownText]);

  useEffect(
    () => () => {
      if (baseTitleRef.current !== null && typeof document !== "undefined") {
        document.title = baseTitleRef.current;
        baseTitleRef.current = null;
      }
    },
    [],
  );

  const handleStart = () => {
    const timestamp = Date.now();
    const initiallyVisible =
      typeof document === "undefined"
        ? true
        : document.visibilityState !== "hidden";
    setNow(timestamp);
    setJustCompleted(null);
    setSession(
      startFocusSession({
        id: createFocusId(timestamp),
        intent: resolvedIntent,
        sourceApp,
        plannedDurationMs: selectedMinutes * 60_000,
        presenceMode,
        awayGraceMs,
        startedAt: timestamp,
        initiallyVisible,
      }),
    );
  };

  const handlePauseOrResume = () => {
    const timestamp = Date.now();
    setNow(timestamp);
    setSession((current) => {
      if (!current) {
        return null;
      }
      return current.status === "paused"
        ? resumeFocusSession(current, timestamp)
        : pauseFocusSession(current, timestamp, "manual");
    });
  };

  const handleFinishNow = () => {
    if (!session) {
      return;
    }
    const timestamp = Date.now();
    const completed = completeFocusSession(session, timestamp);
    const receipt = createFocusCompletionReceipt(completed);
    setNow(timestamp);
    setLastReceipt(receipt);
    setJustCompleted(receipt);
    setSession(null);
    onCompleteRef.current?.(receipt);
  };

  const handleCancel = () => {
    if (!session) {
      return;
    }
    const timestamp = Date.now();
    abandonFocusSession(session, timestamp);
    setNow(timestamp);
    setSession(null);
  };

  const handlePresenceModeToggle = () => {
    const nextMode: FocusPresenceMode =
      (session?.presenceMode ?? presenceMode) === "auto-pause"
        ? "track-only"
        : "auto-pause";
    const timestamp = Date.now();
    setPresenceMode(nextMode);
    setNow(timestamp);
    setSession((current) =>
      current ? setFocusPresenceMode(current, nextMode, timestamp) : null,
    );
  };

  const activePresenceMode = session?.presenceMode ?? presenceMode;
  const tumbleHref = tumbleTimeBaseUrl
    ? buildTumbleTimeHref({
        baseUrl: tumbleTimeBaseUrl,
        intent: resolvedIntent,
        minutes: justCompleted
          ? justCompleted.earnedMinutes
          : session
            ? Math.round(session.plannedDurationMs / 60_000)
            : selectedMinutes,
        sourceApp,
      })
    : null;

  let presenceBadge: { label: string; tone: Tone } | null = null;
  if (snapshot) {
    if (snapshot.isPaused && snapshot.pauseReason === "away") {
      presenceBadge = { label: "Paused while away", tone: "warning" };
    } else if (snapshot.isPaused) {
      presenceBadge = { label: "Paused", tone: "neutral" };
    } else if (snapshot.isAway && snapshot.awayGraceRemainingMs !== null) {
      presenceBadge = {
        label: `Away · ${Math.ceil(snapshot.awayGraceRemainingMs / 1000)}s grace`,
        tone: "warning",
      };
    } else if (snapshot.isAway) {
      presenceBadge = { label: "Tab away", tone: "info" };
    } else {
      presenceBadge = {
        label: `Present · ${snapshot.presencePercent}%`,
        tone: "success",
      };
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className={cx(
        "m-focus-sprint",
        session && "m-focus-sprint--active",
        className,
      )}
      {...props}
    >
      <div className="m-focus-sprint__top">
        <div className="m-focus-sprint__identity">
          {eyebrow ? (
            <span className="m-focus-sprint__eyebrow">{eyebrow}</span>
          ) : null}
          <div className="m-focus-sprint__title-row">
            <strong className="m-focus-sprint__title" id={headingId}>
              {title}
            </strong>
            {presenceBadge ? (
              <StatusPill tone={presenceBadge.tone}>
                {presenceBadge.label}
              </StatusPill>
            ) : lastReceipt && !justCompleted ? (
              <StatusPill tone="neutral">
                {`Last: ${lastReceipt.earnedMinutes}m · ${lastReceipt.presencePercent}% present`}
              </StatusPill>
            ) : null}
          </div>
          {subtitle && !session ? (
            <p className="m-focus-sprint__subtitle">{subtitle}</p>
          ) : null}
        </div>

        {snapshot && session ? (
          <div className="m-focus-sprint__live">
            <span aria-live="off" className="m-focus-sprint__clock">
              {countdownText}
            </span>
            <div className="m-focus-sprint__actions">
              <Button onClick={handlePauseOrResume} variant="secondary">
                {snapshot.isPaused ? "Resume" : "Pause"}
              </Button>
              <Button onClick={handleFinishNow} variant="primary">
                Done
              </Button>
              <Button onClick={handleCancel} variant="ghost">
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="m-focus-sprint__controls">
            <Tabs
              aria-label="Focus sprint duration"
              className="m-focus-sprint__presets"
              mode="selection"
              onValueChange={(val) => setSelectedMinutes(Number(val))}
              tabs={safePresets.map((mins) => ({
                label: `${mins}m`,
                value: String(mins),
              }))}
              value={String(selectedMinutes)}
            />
            <Button
              aria-pressed={activePresenceMode === "auto-pause"}
              className="m-focus-sprint__mode"
              onClick={handlePresenceModeToggle}
              variant="ghost"
            >
              {activePresenceMode === "auto-pause"
                ? "Auto-pause away"
                : "Track presence"}
            </Button>
            <Button onClick={handleStart} variant="primary">
              {`Start ${selectedMinutes}m`}
            </Button>
            {tumbleHref ? (
              <ButtonLink
                className="m-focus-sprint__external"
                href={tumbleHref}
                rel="noreferrer"
                target="_blank"
                variant="ghost"
              >
                TumbleTime ↗
              </ButtonLink>
            ) : null}
          </div>
        )}
      </div>

      {snapshot && session ? (
        <div className="m-focus-sprint__progress">
          <ProgressBar
            label={`${Math.round(session.plannedDurationMs / 60_000)}m sprint · ${activePresenceMode === "auto-pause" ? "auto-pauses after 1m away" : "tracking browser presence"}`}
            max={100}
            value={Math.round(snapshot.progressRatio * 100)}
            valueLabel={`${Math.floor(snapshot.activeElapsedMs / 60_000)}m of ${Math.round(session.plannedDurationMs / 60_000)}m`}
          />
        </div>
      ) : null}

      {justCompleted && !session ? (
        <div className="m-focus-sprint__receipt" role="status">
          <span>
            {`Completed ${justCompleted.earnedMinutes}m sprint (${justCompleted.presencePercent}% on page).`}
          </span>
          {tumbleHref ? (
            <a
              className="m-focus-sprint__receipt-link"
              href={tumbleHref}
              rel="noreferrer"
              target="_blank"
            >
              {`Credit +${justCompleted.earnedMinutes}m in TumbleTime ↗`}
            </a>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
