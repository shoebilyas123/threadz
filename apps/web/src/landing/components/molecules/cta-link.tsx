import type { ComponentProps } from 'react';
import { Link } from 'react-router';

interface CtaLinkProps extends ComponentProps<'a'> {
  href: string;
  external: boolean;
}

/**
 * Renders a plain anchor for off-site targets and a router link for in-app ones.
 * @param props Anchor props, plus whether the target leaves the site.
 * @returns The link element.
 */
export function CtaLink({ href, external, children, ...props }: CtaLinkProps) {
  return external ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <Link to={href} {...props}>
      {children}
    </Link>
  );
}
