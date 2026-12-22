import { forwardRef, useImperativeHandle, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import { useTranslation } from "react-i18next";

interface IProps {
  onRemoved?: (removeFile: boolean) => void;
}

export interface IRemoveBackupDialogRef {
  openDialog: () => void;
}

const RemoveBackupDialog = forwardRef<IRemoveBackupDialogRef, IProps>(
  ({ onRemoved }, ref) => {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [checked, setChecked] = useState(true);

    useImperativeHandle(ref, () => ({
      openDialog: () => {
        setOpen(true);
        setChecked(true);
      },
    }));

    const handleClose = () => {
      setOpen(false);
    };

    const handleRemove = () => {
      onRemoved && onRemoved(checked);
      setOpen(false);
    };

    return (
      <Dialog open={open} onClose={handleClose} fullWidth>
        <DialogTitle>
          {t("page.manage-backup.remove-confirm-dialog.title")}
        </DialogTitle>
        <DialogContent>
          <FormControlLabel
            control={
              <Checkbox
                checked={checked}
                onChange={(event) => setChecked(event.target.checked)}
              />
            }
            label={t("page.manage-backup.remove-confirm-dialog.remove-file")}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary">
            {t("common.button.cancel")}
          </Button>
          <Button onClick={handleRemove} color="primary" variant="contained">
            {t("common.button.delete")}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }
);

export default RemoveBackupDialog;
