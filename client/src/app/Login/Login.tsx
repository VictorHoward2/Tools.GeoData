import { useState } from "react";
import { useFormik } from "formik";
import * as yup from "yup";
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
  LockOutlined,
  PersonOutlineRounded,
  VisibilityOffOutlined,
  VisibilityOutlined,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import i18n from "../../config/i18n";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { useAuthContext } from "../../contexts/useAuthContext";
import { Link } from "react-router-dom";
import { ERoutePath } from "../../config/route";
import Main from "../common/Main";

// Keep login validation permissive so legacy accounts are never blocked client-side
const validationSchema = yup.object({
  username: yup
    .string()
    .trim()
    .required(i18n.t("error.validation.username-required")),
  password: yup
    .string()
    .required(i18n.t("error.validation.password-required")),
});

export default function Login() {
  const { t } = useTranslation();
  const auth = useAuthContext();

  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const formik = useFormik({
    initialValues: {
      username: "",
      password: "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      setFormError("");
      try {
        const response = await fetcher.login({
          username: values.username.trim(),
          password: values.password,
        });
        auth.login(response);
      } catch (error: unknown) {
        const resError = error as IRequestError & { status?: number };
        switch (resError?.code) {
          case EErrorCode.LOGIN_PASSWORD_INCORRECT: {
            setErrors({ password: t("error.request.password-incorrect") });
            break;
          }
          case EErrorCode.LOGIN_USERNAME_NOT_FOUND: {
            setErrors({ username: t("error.request.username-not-found") });
            break;
          }
          case EErrorCode.ACCOUNT_INACTIVE: {
            setErrors({ username: t("error.request.account-inactive") });
            break;
          }
          default: {
            if (resError?.status === 429) {
              setFormError(
                "Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi ít phút rồi thử lại."
              );
            } else {
              setFormError(
                "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại."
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
        alignItems: "center",
        px: [1.5, 2],
        py: [2, 3],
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
          maxWidth: 430,
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.65)",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(10px)",
          boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
          px: [2.5, 3.5],
          py: [3, 3.75],
          maxHeight: "100%",
          overflowY: "auto",
        }}
      >
        {/* Brand Header */}
        <Stack alignItems="center" textAlign="center" gap={0.75} sx={{ mb: 2.75 }}>
          <Box
            component="img"
            src="/images/logo-bchh.png"
            alt="SVG-2M"
            sx={{ width: 52, height: 52, objectFit: "contain", mb: 0.25 }}
          />
          <Typography variant="h5" fontWeight={700} color="#0f172a">
            {t("common.title.login")}
          </Typography>
          <Typography variant="body2" color="#64748b">
            Hệ thống giám sát dữ liệu bức xạ SVG-2M
          </Typography>
        </Stack>

        {formError && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
            {formError}
          </Alert>
        )}

        {/* Form Section */}
        <form onSubmit={formik.handleSubmit} noValidate>
          <Stack gap={1.25}>
            <TextField
              fullWidth
              id="username"
              name="username"
              label={t("page.login.username")}
              variant="outlined"
              autoComplete="username"
              autoFocus
              value={formik.values.username}
              onChange={(e) => {
                if (formError) setFormError("");
                formik.handleChange(e);
              }}
              onBlur={formik.handleBlur}
              error={formik.touched.username && Boolean(formik.errors.username)}
              helperText={
                (formik.touched.username && formik.errors.username) || " "
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineRounded sx={{ color: "#64748b" }} />
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              fullWidth
              id="password"
              name="password"
              label={t("page.login.password")}
              type={showPassword ? "text" : "password"}
              variant="outlined"
              autoComplete="current-password"
              value={formik.values.password}
              onChange={(e) => {
                if (formError) setFormError("");
                formik.handleChange(e);
              }}
              onBlur={formik.handleBlur}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={
                (formik.touched.password && formik.errors.password) || " "
              }
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined sx={{ color: "#64748b", fontSize: 20 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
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
                py: 1.15,
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.98rem",
                boxShadow: "none",
                "&:hover": { boxShadow: "none" },
              }}
            >
              {formik.isSubmitting ? "Đang đăng nhập..." : t("common.button.login")}
            </Button>
          </Stack>
        </form>

        {/* Navigate to signup page */}
        <Typography
          variant="body2"
          color="#475569"
          sx={{ mt: 2.5, textAlign: "center" }}
        >
          {t("page.login.do-not-have-account-msg")}{" "}
          <Box
            component={Link}
            to={ERoutePath.SIGNUP}
            sx={{
              color: "#0284c7",
              fontWeight: 700,
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            {t("common.button.register")}
          </Box>
        </Typography>
      </Card>
    </Main>
  );
}
