import Link from "next/link";
import { Wordmark } from "@milesstill/core";
import { PageContainer } from "../../Shared/PageContainer";
import classes from "../Landing.module.css";

// The footer is the wordmark and a short set of links. It links only to pages that exist. Terms and privacy come with those pages.
export function SiteFooter() {
  return (
    <footer className={classes.footer}>
      <PageContainer>
        <div className={classes.footerInner}>
          <Wordmark variant="auto" height={24} />
          <nav aria-label="Footer">
            <ul className={classes.footerNav}>
              <li>
                <Link href="/why-miles-still/" style={{ color: "var(--milesstill-violet)" }}>
                  Why Miles Still
                </Link>
              </li>
              <li>
                <Link href="/sign-in/" style={{ color: "var(--milesstill-violet)" }}>
                  Log in
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </PageContainer>
    </footer>
  );
}
