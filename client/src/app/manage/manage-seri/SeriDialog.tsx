import { forwardRef, useImperativeHandle, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from "@mui/material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { ISeriExposedDetail, ISeriExposedSimple } from "../../../api/data";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import { useTranslation } from "react-i18next";
import i18n from "../../../config/i18n";

export interface ISeriFormData {
  value: string;
  unit: string;
  phone: string;
}

interface IProps {
  onUpdated?: (seri: ISeriExposedSimple, isUpdate: boolean) => void;
}

export interface ISeriDialogRef {
  openDialog: (preData?: ISeriExposedDetail, isReadOnly?: boolean) => void;
}

const SeriDialog = forwardRef<ISeriDialogRef, IProps>(({ onUpdated }, ref) => {
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [data, setData] = useState<ISeriExposedDetail | null>(null);

  const formik = useFormik<ISeriFormData>({
    initialValues: {
      value: "",
      unit: "",
      phone: "",
    },
    validationSchema: Yup.object({
      value: Yup.string()
        .matches(
          /^[a-zA-Z0-9]+$/,
          i18n.t("error.validation.only-number-and-char")
        )
        .min(
          5,
          i18n.t("error.validation.seri-value-at-least-most", {
            from: 5,
            to: 10,
          })
        )
        .max(
          10,
          i18n.t("error.validation.seri-value-at-least-most", {
            from: 5,
            to: 10,
          })
        )
        .required(i18n.t("error.validation.seri-value-required")),
      unit: Yup.string().required(i18n.t("error.validation.unit-required")),
      phone: Yup.string()
        .matches(
          /^(\+84|0)[3-9]\d{8}$/,
          i18n.t("error.validation.phone-invalid")
        )
        .required(i18n.t("error.validation.phone-required")),
    }),
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      try {
        if (data != null) {
          const seri = await fetcher.updateSeri(data.value, values);
          onUpdated && onUpdated(seri, true);
        } else {
          const seri = await fetcher.createSeri(values);
          onUpdated && onUpdated(seri, false);
        }
        handleClose();
      } catch (error) {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.RESOURCE_EXISTED: {
            setErrors({ value: t("error.request.seri-already-existed") });
            break;
          }
        }
      } finally {
        setSubmitting(false);
      }
    },
  });

  useImperativeHandle(ref, () => ({
    openDialog: (preData?: ISeriExposedDetail, isReadOnly: boolean = false) => {
      if (preData) {
        formik.setValues({
          phone: preData.phone ?? "",
          unit: preData.unit ?? "",
          value: preData.value,
        });
        setData(preData);
      } else {
        formik.setValues({
          value: "",
          unit: "",
          phone: "",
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
          ? t("page.manage-seri.seri-dialog.title-detail")
          : data
          ? t("page.manage-seri.seri-dialog.title-update")
          : t("page.manage-seri.seri-dialog.title-register")}
      </DialogTitle>
      <DialogContent>
        <TextField
          fullWidth
          label={t("page.manage-seri.seri-dialog.value")}
          name="value"
          value={formik.values.value}
          onChange={formik.handleChange}
          error={formik.touched.value && Boolean(formik.errors.value)}
          helperText={(formik.touched.value && formik.errors.value) || " "}
          margin="dense"
          disabled={readOnly || data != null}
        />
        <TextField
          sx={{ marginTop: "0px" }}
          fullWidth
          label={t("page.manage-seri.seri-dialog.unit")}
          name="unit"
          value={formik.values.unit}
          onChange={formik.handleChange}
          error={formik.touched.unit && Boolean(formik.errors.unit)}
          helperText={(formik.touched.unit && formik.errors.unit) || " "}
          margin="dense"
          disabled={readOnly}
        />
        <TextField
          sx={{ marginTop: "0px" }}
          fullWidth
          label={t("page.manage-seri.seri-dialog.phone")}
          name="phone"
          value={formik.values.phone}
          onChange={formik.handleChange}
          error={formik.touched.phone && Boolean(formik.errors.phone)}
          helperText={(formik.touched.phone && formik.errors.phone) || " "}
          margin="dense"
          disabled={readOnly}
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

export default SeriDialog;
