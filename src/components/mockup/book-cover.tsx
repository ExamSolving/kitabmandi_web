import type { CSSProperties } from "react";

import styles from "./book-cover.module.css";

export type BookCoverProps = {
  kind: "book" | "notebook";
  title: string;
  subtitle: string;
  /** CSS backgrounds (gradients) for the cover, the second book behind it and the surface. */
  cover: string;
  back?: string;
  scene: string;
};

/** Decorative stand-in for a listing photo. Fills its positioned parent; scale it with font-size. */
export function BookCover({ kind, title, subtitle, cover, back, scene }: BookCoverProps) {
  const style = { "--cover": cover, "--back": back ?? cover, "--scene": scene } as CSSProperties;

  return (
    <div className={styles.scene} style={style} aria-hidden="true">
      {kind === "book" && back ? <div className={styles.back} /> : null}
      {kind === "book" ? (
        <div className={styles.book}>
          <span className={styles.title}>{title}</span>
          <span className={styles.subtitle}>{subtitle}</span>
          <span className={styles.band} />
          <span className={styles.emblem} />
        </div>
      ) : (
        <div className={`${styles.book} ${styles.notebook}`}>
          <span className={styles.label}>
            <span className={styles.title}>{title}</span>
            <span className={styles.subtitle}>{subtitle}</span>
          </span>
          <span className={styles.lines}>
            <span />
            <span />
            <span />
          </span>
        </div>
      )}
    </div>
  );
}
