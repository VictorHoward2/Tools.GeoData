import { forwardRef, useImperativeHandle, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
} from "@mui/material";
import { useTranslation } from "react-i18next";

export interface IConfirmDialogRef {
  openDialog: (callback: (confirmed: boolean) => void) => void;
}

interface IProps {
  title: string;
  content: string;
}

const ConfirmDialog = forwardRef<IConfirmDialogRef, IProps>(
  ({ content, title }, ref) => {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [callback, setCallback] = useState<(confirmed: boolean) => void>(
      () => {}
    );

    useImperativeHandle(ref, () => ({
      openDialog: (callback) => {
        setCallback(() => callback);
        setOpen(true);
      },
    }));

    const handleClose = (confirmed: boolean) => {
      setOpen(false);
      if (callback) callback(confirmed);
    };

    return (
      <Dialog open={open} onClose={() => handleClose(false)}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>{content}</DialogContent>
        <DialogActions>
          <Button onClick={() => handleClose(false)} color="secondary">
            {t("common.button.cancel")}
          </Button>
          <Button
            variant="contained"
            onClick={() => handleClose(true)}
            color="primary"
            autoFocus
          >
            {t("common.button.ok")}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }
);

export default ConfirmDialog;
