import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { IUserExposedSimple } from "../../../api/data";
import { fetcher } from "../../../api";
import { useTranslation } from "react-i18next";
import i18n from "../../../config/i18n";

interface IProps {
  onUpdated?: (user: IUserExposedSimple, isUpdated: boolean) => void;
  forceLogout?: (userId: string) => void;
  auth?: IUserExposedSimple | null;
}

export interface IChangePasswordDialogRef {
  openDialog: (userId: string) => void;
}

const validationRegisterSchema = Yup.object({
  password: Yup.string()
    .min(8, i18n.t("error.validation.password-at-least", { count: 8 }))
    .matches(/[a-z]/, i18n.t("error.validation.password-lower"))
    .matches(/[A-Z]/, i18n.t("error.validation.password-upper"))
    .matches(/\d/, i18n.t("error.validation.password-number"))
    .matches(
      /[!@#$%^&*(),.?":{}|<>]/,
      i18n.t("error.validation.password-special")
    )
    .required(i18n.t("error.validation.password-required")),
  confirmPassword: Yup.string()
    .oneOf(
      [Yup.ref("password"), ""],
      i18n.t("error.validation.confirm-password-match")
    )
    .required(i18n.t("error.validation.confirm-password-required")),
});

const ChangePasswordDialog = forwardRef<IChangePasswordDialogRef, IProps>(
  ({ onUpdated, forceLogout, auth }, ref) => {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [checked, setChecked] = useState(false);
    const userIdRef = useRef<string | null>(null);

    const formik = useFormik({
      initialValues: {
        password: "",
        confirmPassword: "",
      },
      validationSchema: validationRegisterSchema,
      onSubmit: async (values, { setSubmitting }) => {
        if (userIdRef.current == null) return;
        try {
          const user = await fetcher.changePassword(
            userIdRef.current,
            values.password
          );
          setOpen(false);
          if (checked) {
            forceLogout && forceLogout(user._id);
          }
          onUpdated && onUpdated(user, true);
        } finally {
          setSubmitting(false);
        }
      },
    });

    useImperativeHandle(ref, () => ({
      openDialog: (userId: string) => {
        userIdRef.current = userId;
        setOpen(true);
        setChecked(false);
        formik.resetForm();
      },
    }));

    const handleClose = () => {
      setOpen(false);
      formik.resetForm();
    };

    return (
      <Dialog open={open} onClose={handleClose} fullWidth>
        <DialogTitle>{t("page.manage-user.password-dialog.title")}</DialogTitle>
        <DialogContent>
          {/* Password field */}
          <TextField
            fullWidth
            margin="normal"
            label={t("page.manage-user.password-dialog.password")}
            name="password"
            type="password"
            value={formik.values.password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.password && Boolean(formik.errors.password)}
            helperText={formik.touched.password && formik.errors.password}
          />

          {/* Confirm Password field */}
          <TextField
            fullWidth
            margin="normal"
            label={t("page.manage-user.password-dialog.confirm-password")}
            name="confirmPassword"
            type="password"
            value={formik.values.confirmPassword}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={
              formik.touched.confirmPassword &&
              Boolean(formik.errors.confirmPassword)
            }
            helperText={
              formik.touched.confirmPassword && formik.errors.confirmPassword
            }
          />

          {auth?._id !== userIdRef.current && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                />
              }
              label={t("page.manage-user.password-dialog.logout")}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary">
            {t("common.button.close")}
          </Button>
          <Button
            onClick={formik.submitForm}
            color="primary"
            variant="contained"
          >
            {t("common.button.update")}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }
);

export default ChangePasswordDialog;
