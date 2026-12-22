import { useTranslation } from "react-i18next";
import "../../styles/NoAccess.scss";

export default function NoAccess() {
  const { t } = useTranslation();

  return (
    <div id="noaccess">
      <div className="lock"></div>
      <div className="message">
        <h1>{t("common.component.no-access.title")}</h1>
        <p>{t("common.component.no-access.content")}</p>
      </div>
    </div>
  );
}
