import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  AppFrame,
  Button,
  ButtonLink,
  Card,
  ChoiceCard,
  ChoiceGroup,
  EmptyState,
  Hero,
  Metric,
  Modal,
  NotFound,
  Notice,
  PageHeader,
  PageSection,
  ProgressBar,
  ProgressSteps,
  SeamCell,
  SeamGrid,
  SelectField,
  ShellLayout,
  Skeleton,
  StatusPill,
  Tabs,
  TextField,
  TextareaField,
  ThemeToggle,
} from "./components";

describe("component primitives", () => {
  it("renders buttons with variant, icon, default type, and label structure", () => {
    const html = renderToStaticMarkup(
      <Button icon={<span data-icon="plus" />} variant="primary">
        Add item
      </Button>,
    );

    expect(html).toContain('class="m-button m-button--primary"');
    expect(html).toContain('type="button"');
    expect(html).toContain('class="m-button__icon"');
    expect(html).toContain('class="m-button__label"');
    expect(html).toContain("Add item");
  });

  it("renders ButtonLink natively or through a custom router render callback", () => {
    const native = renderToStaticMarkup(
      <ButtonLink
        href="/docs"
        icon={<span data-icon="book" />}
        variant="primary"
      >
        Read the docs
      </ButtonLink>,
    );
    const routed = renderToStaticMarkup(
      <ButtonLink
        href="/shows"
        render={({ children, className, href }) => (
          <a className={className} data-router-link="true" href={href}>
            {children}
          </a>
        )}
        variant="secondary"
      >
        Shows
      </ButtonLink>,
    );

    expect(native).toContain("<a ");
    expect(native).toContain('href="/docs"');
    expect(native).toContain('class="m-button m-button--primary"');
    expect(routed).toContain('data-router-link="true"');
    expect(routed).toContain('class="m-button m-button--secondary"');
  });

  it("renders cards with tone, titleAs polymorphism, subtitle, noPadding, and footer", () => {
    const html = renderToStaticMarkup(
      <Card
        actions={<Button>Open</Button>}
        eyebrow="Home"
        footer={<a href="/more">Read more</a>}
        noPadding
        subtitle="Under the title"
        title="Dashboard"
        titleAs="h3"
        tone="accent"
      >
        <dl>
          <Metric inline label="Due" value="3" />
        </dl>
        <StatusPill tone="warning">Due soon</StatusPill>
      </Card>,
    );

    expect(html).toContain('class="m-card m-card--accent"');
    expect(html).toContain('<h3 class="m-card__title">Dashboard</h3>');
    expect(html).toContain('<p class="m-card__subtitle">Under the title</p>');
    expect(html).toContain('class="m-card__body m-card__body--flush"');
    expect(html).toContain('class="m-card__footer"');
    expect(html).toContain('class="m-metric m-metric--inline"');
    expect(html).toContain('class="m-status-pill m-status-pill--warning"');
  });

  it("renders SeamGrid and SeamCell with flush seams and cell tones", () => {
    const html = renderToStaticMarkup(
      <SeamGrid columns={3} flush>
        <SeamCell tone="accent">Summary</SeamCell>
        <SeamCell tone="well">Pending</SeamCell>
        <SeamCell>Active</SeamCell>
      </SeamGrid>,
    );

    expect(html).toContain('class="m-seam-grid m-seam-grid--flush"');
    expect(html).toContain("--m-seam-columns:3");
    expect(html).toContain('class="m-seam-cell m-seam-cell--accent"');
    expect(html).toContain('class="m-seam-cell m-seam-cell--well"');
  });

  it("lays AppFrame out with optional sidebar collapse and centered maxWidth", () => {
    const collapsed = renderToStaticMarkup(
      <AppFrame maxWidth="72rem" sidebar={<span>Nav</span>} sidebarCollapsed>
        Content
      </AppFrame>,
    );
    const single = renderToStaticMarkup(<AppFrame>Content</AppFrame>);

    expect(collapsed).toContain(
      'class="m-app-frame m-app-frame--sidebar m-app-frame--sidebar-collapsed"',
    );
    expect(collapsed).toContain("--m-frame-max-width:72rem");
    expect(collapsed).toContain('class="m-app-frame__content-inner"');
    expect(single).toContain('class="m-app-frame"');
    expect(single).not.toContain("m-app-frame--sidebar");
  });

  it("renders ShellLayout header with StatusPill environment badge", () => {
    const dev = renderToStaticMarkup(
      <ShellLayout
        actions={<button>Menu</button>}
        appName="Effigy Awards"
        environment="dev"
        headerInnerClassName="product-shell"
        maxWidth="1080px"
        mobileNav={<a href="/shows">Shows</a>}
        mobileNavClassName="product-mobile-nav"
        mobileNavLabel="Awards"
        nav={<a href="/">Home</a>}
        navClassName="product-desktop-nav"
      >
        Page
      </ShellLayout>,
    );
    const prod = renderToStaticMarkup(
      <ShellLayout appName="X" environment="prod">
        P
      </ShellLayout>,
    );

    expect(dev).toContain('class="m-shell__brand">Effigy Awards</span>');
    expect(dev).toContain(
      'class="m-status-pill m-status-pill--warning m-shell__env">dev</span>',
    );
    expect(dev).toContain('class="m-app-frame__header-inner product-shell"');
    expect(dev).toContain('class="m-shell__nav product-desktop-nav"');
    expect(prod).not.toContain("m-shell__env");
  });

  it("renders TextField, TextareaField, SelectField, and ChoiceGroup", () => {
    const html = renderToStaticMarkup(
      <>
        <TextField
          error="Required"
          helpText="Use the common name."
          id="item"
          label="Item"
          required
        />
        <TextareaField
          helpText="Optional details."
          id="notes"
          label="Notes"
          rows={3}
        />
        <SelectField defaultValue="monthly" label="Frequency" name="frequency">
          <option value="monthly">Monthly</option>
        </SelectField>
        <ChoiceGroup
          helpText="Pick one winner."
          id="best-picture"
          legend="Best Picture"
        >
          <ChoiceCard
            badge={<StatusPill tone="info">Expect</StatusPill>}
            checked
            description="North Window Pictures"
            label="Orchard at Dusk"
            name="picture"
            onChange={() => {}}
            value="orchard"
          />
        </ChoiceGroup>
      </>,
    );

    expect(html).toContain('aria-describedby="item-help item-error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('class="m-input m-input--textarea"');
    expect(html).toContain('aria-describedby="notes-help"');
    expect(html).toContain('class="m-choice-group"');
    expect(html).toContain('class="m-choice-card m-choice-card--checked"');
    expect(html).toContain("North Window Pictures");
  });

  it("renders Notice with live region semantics and optional slots", () => {
    const polite = renderToStaticMarkup(
      <Notice
        actions={<Button>Retry</Button>}
        live="polite"
        title="Syncing"
        tone="info"
      >
        Updating snapshot.
      </Notice>,
    );
    const assertive = renderToStaticMarkup(
      <Notice live="assertive" tone="danger">
        Connection lost.
      </Notice>,
    );

    expect(polite).toContain('class="m-notice m-notice--info"');
    expect(polite).toContain('role="status"');
    expect(polite).toContain('class="m-notice__title">Syncing</p>');
    expect(assertive).toContain('role="alert"');
  });

  it("renders Hero, PageHeader, PageSection, EmptyState, and NotFound", () => {
    const html = renderToStaticMarkup(
      <>
        <Hero
          actions={<ButtonLink href="/start">Get started</ButtonLink>}
          eyebrow="Studio"
          lede="Durable interfaces."
          title="Morass"
        />
        <PageHeader subtitle="Overview" title="Reports" titleAs="h2" />
        <PageSection label="Section">Body</PageSection>
        <EmptyState
          action={<Button>Create</Button>}
          description="Nothing yet."
          title="No items"
          titleAs="h2"
        />
        <NotFound
          renderHomeLink={({ children, className, href }) => (
            <a className={className} data-spa="true" href={href}>
              {children}
            </a>
          )}
        />
      </>,
    );

    expect(html).toContain('<h1 class="m-hero__title">Morass</h1>');
    expect(html).toContain('<h2 class="m-page-header__title">Reports</h2>');
    expect(html).toContain('<h2 class="m-empty-state__title">No items</h2>');
    expect(html).not.toContain("m-paper");
    expect(html).toContain('data-spa="true"');
  });

  it("renders Tabs, ProgressSteps, ProgressBar, Skeleton, ThemeToggle, and Modal", () => {
    const onClose = vi.fn();
    const html = renderToStaticMarkup(
      <>
        <Tabs
          aria-label="Sections"
          mode="tabs"
          onValueChange={() => {}}
          tabs={[
            { label: "Home", value: "home" },
            { label: "Personal", value: "personal" },
          ]}
          value="home"
        >
          <p>Home panel</p>
        </Tabs>
        <ProgressSteps current={1} steps={["Profile", "Home", "Done"]} />
        <ProgressBar
          label="Completion"
          max={23}
          value={18}
          valueLabel="18 / 23"
        />
        <Skeleton style={{ height: "2rem" }} />
        <ThemeToggle defaultPreference="light" />
        <Modal
          actions={<Button>Save</Button>}
          onClose={onClose}
          open
          title="Add"
        >
          Modal body
        </Modal>
      </>,
    );

    expect(html).toContain('role="tablist"');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="18"');
    expect(html).toContain('aria-valuemax="23"');
    expect(html).toContain("18 / 23");
    expect(html).toContain('class="m-skeleton"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('aria-label="Color theme"');
    expect(html).toContain('role="dialog"');
  });
});
