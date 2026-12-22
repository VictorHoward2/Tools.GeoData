import React from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  TextField,
  Button,
  Typography,
  Card,
  Box,
  useTheme,
  useMediaQuery,
  Stack,
} from "@mui/material";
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
      "error.validation.phone-invalid"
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
      try {
        // Call API
        await fetcher.registerUser({
          username: values.username,
          password: values.password,
          avatar: null,
          email: values.email,
          phone: values.phone,
          fullname: values.fullname,
          role: EUserRole.USER,
          unit: null,
        });
        toast.success(t("page.signup.success-msg"), {
          position: "top-right",
          autoClose: false,
        });
        resetForm();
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

  const theme = useTheme();
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("mobile"));

  return (
    <Main
      sx={{
        display: "flex",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "flex-start",
        px: [1.5, 2],
        py: [1.5, 2],
        backgroundImage: "url('/images/bg-login.jpg')",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      <Card
        sx={{
          maxWidth: "100%",
          width: "600px",
          px: [2, 3],
          py: 2,
          maxHeight: "100%",
          overflowY: "auto",
        }}
      >
        <Typography
          variant="h4"
          fontWeight={"bold"}
          align="center"
          gutterBottom
        >
          {t("common.title.signup")}
        </Typography>

        {/* Form submission */}
        <form onSubmit={formik.handleSubmit}>
          <Box
            display="flex"
            flexDirection="column"
            // gap={0.5}
            sx={{
              marginTop: isSmallScreen ? 2 : 4,
              backgroundColor: isSmallScreen ? "transparent" : "white",
              borderRadius: isSmallScreen ? 0 : 2,
            }}
          >
            <Stack direction={["column", "row"]} gap={1}>
              {/* Username field */}
              <TextField
                fullWidth
                sx={{ marginTop: "0px" }}
                margin="normal"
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

              {/* Full Name field */}
              <TextField
                fullWidth
                sx={{ marginTop: "0px" }}
                margin="normal"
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

            {/* Password field */}
            <TextField
              fullWidth
              sx={{ marginTop: "0px" }}
              margin="normal"
              label={t("page.signup.password")}
              name="password"
              type="password"
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={
                (formik.touched.password && formik.errors.password) || " "
              }
            />

            {/* Confirm Password field */}
            <TextField
              fullWidth
              sx={{ marginTop: "0px" }}
              margin="normal"
              label={t("page.signup.confirm-password")}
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
                (formik.touched.confirmPassword &&
                  formik.errors.confirmPassword) ||
                " "
              }
            />

            {/* Email field */}
            <TextField
              fullWidth
              sx={{ marginTop: "0px" }}
              margin="normal"
              label={t("page.signup.email")}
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
              fullWidth
              sx={{ marginTop: "0px" }}
              margin="normal"
              label={t("page.signup.phone")}
              name="phone"
              value={formik.values.phone}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.phone && Boolean(formik.errors.phone)}
              helperText={(formik.touched.phone && formik.errors.phone) || " "}
            />

            {/* Submit button */}
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={!formik.isValid || formik.isSubmitting}
            >
              {t("common.button.signup")}
            </Button>
          </Box>
        </form>

        {/* Navigate to login page */}
        <Typography variant="body2" sx={{ marginTop: 2, textAlign: "center" }}>
          {t("page.signup.already-have-account-msg")}
          <Link
            to={ERoutePath.LOGIN}
            style={{ color: "blue", textDecoration: "none" }}
          >
            {t("common.button.login")}
          </Link>
        </Typography>
      </Card>
    </Main>
  );
};

export default SignUp;
