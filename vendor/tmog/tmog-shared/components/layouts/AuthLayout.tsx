import { Box, Heading } from "@tmog/react";
import { memo, type ReactNode } from "react";
import { GuestLanguageSwitcher } from "@shared/components/GuestLanguageSwitcher.managed";

type AuthLayoutProps = {
  children: ReactNode;
  /**
   * Guest language selector in the top-right corner. `/register` opts out: its
   * own language Select is the single control on that page.
   */
  showLanguageSwitcher?: boolean;
};

export function AuthLayout({
  children,
  showLanguageSwitcher = true,
}: AuthLayoutProps) {
  return (
    <main>
      <article className="relative flex h-screen w-full flex-col items-center justify-center overflow-hidden bg-background">
        {showLanguageSwitcher ? (
          <div className="absolute top-4 right-4 z-20">
            <GuestLanguageSwitcher />
          </div>
        ) : null}
        <div className="relative z-10">{children}</div>
      </article>
    </main>
  );
}

type AuthHeaderProps = {
  children: ReactNode;
  subtitle?: ReactNode;
};

export function AuthHeader({ children, subtitle }: AuthHeaderProps) {
  return (
    <Heading size="2xl" glow variant="primary" className="text-center">
      {children}
      {subtitle ? (
        <p className="text-sm leading-xl font-normal">{subtitle}</p>
      ) : null}
    </Heading>
  );
}

type MainPanelProps = {
  children: ReactNode;
};

export function MainPanel({ children }: MainPanelProps) {
  return (
    <Box
      variant="primary"
      padding="2xl"
      className="md:max-w-220 md:min-w-200 w-full"
    >
      {children}
    </Box>
  );
}

export default memo(AuthLayout);
