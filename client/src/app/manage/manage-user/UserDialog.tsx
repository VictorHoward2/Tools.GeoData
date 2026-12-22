import { forwardRef, useImperativeHandle, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Select,
  MenuItem,
  Stack,
  FormControl,
  InputLabel,
} from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { IUserExposedDetail, IUserExposedSimple } from "../../../api/data";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import { useTranslation } from "react-i18next";
import { EUserRole } from "../../../data";
import i18n from "../../../config/i18n";

interface IProps {
  onUpdated?: (user: IUserExposedSimple, isUpdate: boolean) => void;
}

export interface IUserDialogRef {
  openDialog: (preData?: IUserExposedDetail, isReadOnly?: boolean) => void;
}

const validationRegisterSchema = Yup.object({
  username: Yup.string()
    .matches(/^\S*$/, i18n.t("error.validation.username-space"))
    .matches(/^[a-zA-Z0-9]{3,20}$/, i18n.t("error.validation.username-invalid"))
    .min(
      4,
      i18n.t("error.validation.username-at-least-most", {
        from: 4,
        to: 20,
      })
    )
    .max(
      20,
      i18n.t("error.validation.username.username-at-least-most", {
        from: 4,
        to: 20,
      })
    )
    .required(i18n.t("error.validation.username-required")),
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
  email: Yup.string()
    .email(i18n.t("error.validation.email-format"))
    .required(i18n.t("error.validation.email-required")),
  phone: Yup.string()
    .matches(
      /^(?:\+84|0)(?:\d{1,3})[-.\s]?\d{3}[-.\s]?\d{4,5}$/,
      "error.validation.phone-invalid"
    )
    .required(i18n.t("error.validation.phone-required")),
  role: Yup.number().required(i18n.t("error.validation.role-required")),
  unit: Yup.string()
    .min(
      3,
      i18n.t("error.validation.unit-at-least-most", {
        from: 3,
        to: 100,
      })
    )
    .max(
      100,
      i18n.t("error.validation.unit-at-least-most", {
        from: 3,
        to: 100,
      })
    )
    .required(i18n.t("error.validation.unit-required")),
  fullname: Yup.string()
    .min(
      3,
      i18n.t("error.validation.fullname-at-least-most", {
        from: 3,
        to: 20,
      })
    )
    .max(
      20,
      i18n.t("error.validation.fullname-at-least-most", {
        from: 3,
        to: 20,
      })
    )
    .required(i18n.t("error.validation.fullname-required")),
});

const validationUpdateSchema = Yup.object({
  email: Yup.string()
    .email(i18n.t("error.validation.email-format"))
    .required(i18n.t("error.validation.email-required")),
  phone: Yup.string()
    .matches(
      /^(?:\+84|0)(?:\d{1,3})[-.\s]?\d{3}[-.\s]?\d{4,5}$/,
      "error.validation.phone-invalid"
    )
    .required(i18n.t("error.validation.phone-required")),
  unit: Yup.string()
    .min(
      3,
      i18n.t("error.validation.unit-at-least-most", {
        from: 3,
        to: 100,
      })
    )
    .max(
      100,
      i18n.t("error.validation.unit-at-least-most", {
        from: 3,
        to: 100,
      })
    )
    .required(i18n.t("error.validation.unit-required")),
  fullname: Yup.string()
    .min(
      3,
      i18n.t("error.validation.fullname-at-least-most", {
        from: 3,
        to: 20,
      })
    )
    .max(
      20,
      i18n.t("error.validation.fullname-at-least-most", {
        from: 3,
        to: 20,
      })
    )
    .required(i18n.t("error.validation.fullname-required")),
});

const UserDialog = forwardRef<IUserDialogRef, IProps>(({ onUpdated }, ref) => {
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [data, setData] = useState<IUserExposedDetail | null>(null);

  const formik = useFormik({
    initialValues: {
      username: "",
      password: "",
      email: "",
      phone: "",
      unit: "",
      fullname: "",
      role: EUserRole.USER,
    },
    validationSchema:
      data == null ? validationRegisterSchema : validationUpdateSchema,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      try {
        if (data != null) {
          const user = await fetcher.changeUserInfo(data._id, {
            avatar: null,
            email: values.email,
            phone: values.phone,
            fullname: values.fullname,
            unit: values.unit,
          });

          handleClose();
          onUpdated && onUpdated(user as IUserExposedSimple, true);
        } else {
          const user = await fetcher.registerUser(
            {
              username: values.username,
              password: values.password,
              avatar: null,
              email: values.email,
              phone: values.phone,
              fullname: values.fullname,
              role: values.role,
              unit: values.unit,
            },
            {
              auth: true,
            }
          );
          handleClose();
          onUpdated && onUpdated(user as IUserExposedSimple, false);
        }
      } catch (error: any) {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.REGISTER_USERNAME_EXISTED: {
            setErrors({ username: t("error.request.username-existed") });
            break;
          }
          case EErrorCode.REGISTER_PHONE_EXISTED: {
            setErrors({ phone: t("error.request.phone-existed") });
            break;
          }
          case EErrorCode.REGISTER_EMAIL_EXISTED: {
            setErrors({ username: t("error.request.email-existed") });
            break;
          }
          default: {
            break;
          }
        }
      } finally {
        setSubmitting(false);
      }
    },
  });

  useImperativeHandle(ref, () => ({
    openDialog: (preData?: IUserExposedDetail, isReadOnly: boolean = false) => {
      if (preData) {
        formik.setValues({
          email: preData.email ?? "",
          fullname: preData.fullname ?? "",
          password: "",
          phone: preData.phone ?? "",
          role: preData.role,
          unit: preData.unit ?? "",
          username: preData.username,
        });
        setData(preData);
      } else {
        formik.setValues({
          username: "",
          password: "",
          email: "",
          phone: "",
          unit: "",
          fullname: "",
          role: EUserRole.USER,
        });
        setData(null);
      }
      setReadOnly(isReadOnly);
      setOpen(true);
    },
  }));

  const handleClose = () => {
    setOpen(false);
    formik.resetForm();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth>
      <DialogTitle>
        {readOnly
          ? t("page.manage-user.user-dialog.title-read")
          : data
          ? t("page.manage-user.user-dialog.title-update")
          : t("page.manage-user.user-dialog.title-register")}
      </DialogTitle>
      <DialogContent>
        <Stack
          direction={"row"}
          gap={1}
          alignItems={"center"}
          display={["block", "flex", "flex"]}
        >
          <TextField
            fullWidth
            margin="normal"
            label={t("page.manage-user.user-dialog.username")}
            name="username"
            value={formik.values.username}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.username && Boolean(formik.errors.username)}
            helperText={
              (formik.touched.username && formik.errors.username) || " "
            }
            disabled={readOnly || data != null}
          />

          <FormControl
            fullWidth
            sx={{ marginTop: ["unset", "-14px", "-14px"] }}
          >
            <InputLabel id="user-dialog-select-role">
              {t("page.manage-user.user-dialog.role")}
            </InputLabel>
            <Select
              labelId="user-dialog-select-role"
              fullWidth
              label={t("page.manage-user.user-dialog.role")}
              name="role"
              type="text"
              value={formik.values.role}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.role && Boolean(formik.errors.role)}
              disabled={readOnly || data != null}
            >
              <MenuItem value={EUserRole.USER}>
                {t("common.constant.user.user")}
              </MenuItem>
              <MenuItem value={EUserRole.ADMIN}>
                {t("common.constant.user.admin")}
              </MenuItem>
            </Select>
          </FormControl>
        </Stack>

        {/* Password field */}
        {data == null && (
          <TextField
            fullWidth
            sx={{ marginTop: ["24px", "0px", "0px"] }}
            margin="normal"
            label={t("page.manage-user.user-dialog.password")}
            name="password"
            type="text"
            value={formik.values.password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.password && Boolean(formik.errors.password)}
            helperText={
              (formik.touched.password && formik.errors.password) || " "
            }
            disabled={readOnly}
          />
        )}

        <Stack direction={"row"} gap={1} display={["block", "flex", "flex"]}>
          {/* Email field */}
          <TextField
            fullWidth
            sx={{ marginTop: ["unset", "0px", "0px"] }}
            margin="normal"
            label={t("page.manage-user.user-dialog.email")}
            name="email"
            type="email"
            value={formik.values.email}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.email && Boolean(formik.errors.email)}
            helperText={(formik.touched.email && formik.errors.email) || " "}
          />

          {/* Phone field */}
          <TextField
            sx={{ marginTop: ["unset", "0px", "0px"] }}
            fullWidth
            margin="normal"
            label={t("page.manage-user.user-dialog.phone")}
            name="phone"
            value={formik.values.phone}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.phone && Boolean(formik.errors.phone)}
            helperText={(formik.touched.phone && formik.errors.phone) || " "}
          />
        </Stack>

        {/* Unit field */}
        <TextField
          sx={{ marginTop: "0px" }}
          fullWidth
          margin="normal"
          label={t("page.manage-user.user-dialog.unit")}
          name="unit"
          value={formik.values.unit}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.unit && Boolean(formik.errors.unit)}
          helperText={(formik.touched.unit && formik.errors.unit) || " "}
        />

        {/* Full Name field */}
        <TextField
          sx={{ marginTop: "0px" }}
          fullWidth
          margin="normal"
          label={t("page.manage-user.user-dialog.fullname")}
          name="fullname"
          value={formik.values.fullname}
          onChange={formik.handleChange}
          onBlur={formik.handleBlur}
          error={formik.touched.fullname && Boolean(formik.errors.fullname)}
          helperText={
            (formik.touched.fullname && formik.errors.fullname) || " "
          }
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} color="secondary">
          {t("common.button.close")}
        </Button>
        {!readOnly && (
          <Button
            onClick={formik.submitForm}
            color="primary"
            variant="contained"
          >
            {data ? t("common.button.update") : t("common.button.register")}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
});

export default UserDialog;
