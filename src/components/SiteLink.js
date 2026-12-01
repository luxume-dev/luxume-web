import Link from 'next/link';
import { isExternalHref, normalizeSiteHref, opensNewTab } from '@/lib/siteSettings';

/** Link from dashboard settings: next/link for site pages, <a> for other sites, phone and mail. */
export default function SiteLink({ href, children, ...props }) {
  const resolvedHref = normalizeSiteHref(href);
  if (isExternalHref(resolvedHref)) {
    const newTab = opensNewTab(resolvedHref);
    return (
      <a href={resolvedHref} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener noreferrer' : undefined} {...props}>
        {children}
      </a>
    );
  }
  return (
    <Link href={resolvedHref || '/'} {...props}>
      {children}
    </Link>
  );
}
