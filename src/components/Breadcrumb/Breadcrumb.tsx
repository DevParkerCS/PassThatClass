import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Breadcrumb.module.scss";
import { useBreadcrumbs } from "../../hooks/useBreadcrumbs";

export const Breadcrumb = () => {
  const nav = useNavigate();
  const crumbs = useBreadcrumbs();

  const displayCrumbs = useMemo(() => {
    if (crumbs.length <= 3) return crumbs;

    // show: first, ellipsis, last
    const first = crumbs[0];
    const last = crumbs[crumbs.length - 1];

    return [
      first,
      { label: "…", to: undefined as any, isEllipsis: true },
      last,
    ];
  }, [crumbs]);

  if (crumbs.length === 0) return null;

  return (
    <nav className={styles.breadcrumb} aria-label="Breadcrumb">
      {displayCrumbs.map((crumb: any, index) => {
        const isLast = index === displayCrumbs.length - 1;
        const clickable = !!crumb.to && !isLast && !crumb.isEllipsis;

        return (
          <React.Fragment key={`${crumb.label}-${index}`}>
            <span
              className={`${styles.breadcrumbItem} ${
                clickable ? styles.breadcrumbClickable : ""
              } ${crumb.isEllipsis ? styles.ellipsis : ""}`}
              onClick={() => clickable && nav(crumb.to)}
              title={crumb.isEllipsis ? "" : crumb.label}
              role={clickable ? "link" : undefined}
            >
              {crumb.label}
            </span>

            {!isLast && <span className={styles.separator}>›</span>}
          </React.Fragment>
        );
      })}
    </nav>
  );
};
