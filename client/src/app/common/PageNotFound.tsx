import "../../styles/PageNotFound.scss";
import { Link as MuiLink } from "@mui/material";
import { Link as ReactRouterLink } from "react-router-dom";
import { ERoutePath } from "../../config/route";
import { useTranslation } from "react-i18next";

export default function PageNotFound() {
  const { t } = useTranslation();

  return (
    <div className="page-not-found-container">
      <h1>{t("common.component.page-not-found.lost-page")}</h1>
      <div className="link-container">
        <MuiLink
          component={ReactRouterLink}
          to={ERoutePath.HOME}
          replace={true}
        >
          {t("common.component.page-not-found.go-back-home")}
        </MuiLink>
      </div>
      <section className="error-container">
        <span className="four">
          <span className="screen-reader-text">4</span>
        </span>
        <span className="zero">
          <span className="screen-reader-text">0</span>
        </span>
        <span className="four">
          <span className="screen-reader-text">4</span>
        </span>
      </section>
    </div>
  );
}
