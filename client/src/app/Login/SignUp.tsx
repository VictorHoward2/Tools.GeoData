import React, { useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  VisibilityOffOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import { Link } from "react-router-dom";
import { ERoutePath } from "../../config/route";
import Main from "../common/Main";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { EUserRole } from "../../data";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import i18n from "../../config/i18n";

// Schema validation using Yup
const validationSchema = Yup.object({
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
      i18n.t("error.validation.username-at-least-most", {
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
  confirmPassword: Yup.string()
    .oneOf(
      [Yup.ref("password"), ""],
      i18n.t("error.validation.confirm-password-match")
    )
    .required(i18n.t("error.validation.confirm-password-required")),
  email: Yup.string()
    .email(i18n.t("error.validation.email-format"))
    .required(i18n.t("error.validation.email-required")),
  phone: Yup.string()
    .matches(
      /^(?:\+84|0)(?:\d{1,3})[-.\s]?\d{3}[-.\s]?\d{4,5}$/,
      i18n.t("error.validation.phone-invalid")
    )
    .required(i18n.t("error.validation.phone-required")),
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

const SignUp: React.FC = () => {
  const { t } = useTranslation();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [formError, setFormError] = useState("");

  const formik = useFormik({
    initialValues: {
      username: "",
      password: "",
      confirmPassword: "",
      email: "",
      phone: "",
      fullname: "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setErrors, resetForm }) => {
      setFormError("");
      try {
        await fetcher.registerUser({
          username: values.username.trim(),
          password: values.password,
          avatar: null,
          email: values.email.trim(),
          phone: values.phone.trim(),
          fullname: values.fullname.trim(),
          role: EUserRole.USER,
          unit: null,
        });
        toast.success(t("page.signup.success-msg"), {
          position: "bottom-right",
          autoClose: false,
        });
        resetForm();
      } catch (error: unknown) {
        const resError = error as IRequestError & { status?: number };
        switch (resError?.code) {
          case EErrorCode.REGISTER_USERNAME_EXISTED: {
            setErrors({ username: t("error.request.username-existed") });
            break;
          }
          case EErrorCode.REGISTER_PHONE_EXISTED: {
            setErrors({ phone: t("error.request.phone-existed") });
            break;
          }
          case EErrorCode.REGISTER_EMAIL_EXISTED: {
            setErrors({ email: t("error.request.email-existed") });
            break;
          }
          default: {
            if (resError?.status === 429) {
              setFormError(
                "Bạn đã gửi yêu cầu quá nhiều lần. Vui lòng đợi ít phút rồi thử lại."
              );
            } else {
              setFormError(
                "Không thể gửi yêu cầu đăng ký. Vui lòng kiểm tra thông tin và thử lại."
              );
            }
            break;
          }
        }
      } finally {
        setSubmitting(false);
      }
    },
  });

  return (
    <Main
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: ["flex-start", "center"],
        px: [1.5, 2],
        py: [1.5, 2.5],
        backgroundImage:
          "linear-gradient(135deg, rgba(15, 23, 42, 0.56), rgba(30, 41, 59, 0.44)), url('/images/bg-login.webp')",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      <Card
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 560,
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.65)",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(10px)",
          boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
          px: [2.25, 3.25],
          py: [2.25, 3],
          maxHeight: "100%",
          overflowY: "auto",
        }}
      >
        {/* Brand Header */}
        <Stack alignItems="center" textAlign="center" gap={0.5} sx={{ mb: 2 }}>
          <Box
            component="img"
            src="/images/logo-bchh.png"
            alt="SVG-2M"
            sx={{ width: 46, height: 46, objectFit: "contain" }}
          />
          <Typography variant="h5" fontWeight={700} color="#0f172a">
            {t("common.title.signup")}
          </Typography>
          <Typography variant="body2" color="#64748b">
            Tài khoản mới cần được quản trị viên phê duyệt trước khi đăng nhập
          </Typography>
        </Stack>

        {formError && (
          <Alert severity="error" sx={{ mb: 1.75, borderRadius: "10px" }}>
            {formError}
          </Alert>
        )}

        {/* Form submission */}
        <form onSubmit={formik.handleSubmit} noValidate>
          <Stack gap={0.75}>
            <Stack direction={["column", "row"]} gap={[0.75, 1.25]}>
              <TextField
                fullWidth
                size="small"
                autoComplete="username"
                label={t("page.signup.username")}
                name="username"
                value={formik.values.username}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.username && Boolean(formik.errors.username)
                }
                helperText={
                  (formik.touched.username && formik.errors.username) || " "
                }
              />

              <TextField
                fullWidth
                size="small"
                autoComplete="name"
                label={t("page.signup.fullname")}
                name="fullname"
                value={formik.values.fullname}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={
                  formik.touched.fullname && Boolean(formik.errors.fullname)
                }
                helperText={
                  (formik.touched.fullname && formik.errors.fullname) || " "
                }
              />
            </Stack>

            <TextField
              fullWidth
              size="small"
              autoComplete="new-password"
              label={t("page.signup.password")}
              name="password"
              type={showPassword ? "text" : "password"}
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={
                (formik.touched.password && formik.errors.password) || " "
              }
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label="Hiện/ẩn mật khẩu"
                    >
                      {showPassword ? (
                        <VisibilityOffOutlined fontSize="small" />
                      ) : (
                        <VisibilityOutlined fontSize="small" />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              size="small"
              autoComplete="new-password"
              label={t("page.signup.confirm-password")}
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              value={formik.values.confirmPassword}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={
                formik.touched.confirmPassword &&
                Boolean(formik.errors.confirmPassword)
              }
              helperText={
                (formik.touched.confirmPassword &&
                  formik.errors.confirmPassword) ||
                " "
              }
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      edge="end"
                      aria-label="Hiện/ẩn mật khẩu xác nhận"
                    >
                      {showConfirm ? (
                        <VisibilityOffOutlined fontSize="small" />
                      ) : (
                        <VisibilityOutlined fontSize="small" />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Stack direction={["column", "row"]} gap={[0.75, 1.25]}>
              <TextField
                fullWidth
                size="small"
                autoComplete="email"
                label={t("page.signup.email")}
                name="email"
                type="email"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.email && Boolean(formik.errors.email)}
                helperText={(formik.touched.email && formik.errors.email) || " "}
              />

              <TextField
                fullWidth
                size="small"
                autoComplete="tel"
                label={t("page.signup.phone")}
                name="phone"
                value={formik.values.phone}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.phone && Boolean(formik.errors.phone)}
                helperText={(formik.touched.phone && formik.errors.phone) || " "}
              />
            </Stack>

            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={formik.isSubmitting}
              startIcon={
                formik.isSubmitting ? (
                  <CircularProgress size={18} color="inherit" />
                ) : undefined
              }
              sx={{
                mt: 0.5,
                py: 1.1,
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 700,
                boxShadow: "none",
                "&:hover": { boxShadow: "none" },
              }}
            >
              {formik.isSubmitting ? "Đang gửi yêu cầu..." : t("common.button.signup")}
            </Button>
          </Stack>
        </form>

        {/* Navigate to login page */}
        <Typography
          variant="body2"
          color="#475569"
          sx={{ mt: 2, textAlign: "center" }}
        >
          {t("page.signup.already-have-account-msg")}{" "}
          <Box
            component={Link}
            to={ERoutePath.LOGIN}
            sx={{
              color: "#0284c7",
              fontWeight: 700,
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            {t("common.button.login")}
          </Box>
        </Typography>
      </Card>
    </Main>
  );
};

export default SignUp;
