import classes from "./SkipLink.module.css";

// The first stop for a keyboard user on a public page: it jumps past the header to the content (NFR-002).
export function SkipLink() {
  return (
    <a href="#main" className={classes.skipLink}>
      Skip to content
    </a>
  );
}
