import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { IconButton, IconButtonProps, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { ShareOutlined } from "@mui/icons-material";
import "dayjs/locale/vi";
import { ENavigationPage } from "../navigate/validate";
import { ERoutePath } from "../../config/route";

interface IProps extends IconButtonProps {
  target: ENavigationPage;
  params: URLSearchParams;
}

function copyToClipboard(text: string) {
  navigator.clipboard
    .writeText(text)
    .catch((err) => console.error("Failed to copy:", err));
}

export interface ISharePageButtonRef {
  copy: () => void;
}

const SharePageButton = forwardRef<ISharePageButtonRef, IProps>(
  (props, ref) => {
    const { params, target, ...rest } = props;

    const { t } = useTranslation();

    const [cpyCount, setCpyCount] = useState<number>(0);
    const [tooltip, setTooltip] = useState<string>(
      t("common.component.share-page-button.share")
    );

    const copy = () => {
      copyToClipboard(
        window.location.origin +
          ERoutePath.NAVIGATE_PAGE +
          `?target=${target}&` +
          params.toString()
      );
      setCpyCount(cpyCount + 1);
    };

    useEffect(() => {
      if (cpyCount <= 0) return;
      setTooltip(t("common.component.share-page-button.copied"));

      const timeout = setTimeout(() => {
        setTooltip(t("common.component.share-page-button.share"));
      }, 2000);

      return () => {
        clearTimeout(timeout);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cpyCount]);

    useImperativeHandle(ref, () => ({
      copy: copy,
    }));

    return (
      <>
        <Tooltip title={tooltip}>
          <IconButton {...rest} onClick={copy}>
            <ShareOutlined />
          </IconButton>
        </Tooltip>
      </>
    );
  }
);

export default SharePageButton;
