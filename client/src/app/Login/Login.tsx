import { useFormik } from "formik";
import * as yup from "yup";
import {
  TextField,
  Button,
  Box,
  Typography,
  useMediaQuery,
  useTheme,
  Card,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import i18n from "../../config/i18n";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { useAuthContext } from "../../contexts/useAuthContext";
import { Link } from "react-router-dom";
import { ERoutePath } from "../../config/route";
import Main from "../common/Main";

// Validation schema using Yup
const validationSchema = yup.object({
  username: yup
    .string()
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
  password: yup
    .string()
    .min(8, i18n.t("error.validation.password-at-least", { count: 8 }))
    .matches(/[a-z]/, i18n.t("error.validation.password-lower"))
    .matches(/[A-Z]/, i18n.t("error.validation.password-upper"))
    .matches(/\d/, i18n.t("error.validation.password-number"))
    .matches(
      /[!@#$%^&*(),.?":{}|<>]/,
      i18n.t("error.validation.password-special")
    )
    .required(i18n.t("error.validation.password-required")),
});

export default function Login() {
  const { t } = useTranslation();

  const auth = useAuthContext();

  const formik = useFormik({
    initialValues: {
      username: "",
      password: "",
    },
    validationSchema: validationSchema,
    onSubmit: async (values, { setSubmitting, setErrors }) => {
      try {
        // Call API
        const response = await fetcher.login({
          username: values.username,
          password: values.password,
        });
        auth.login(response);
      } catch (error: any) {
        const resError = error as IRequestError;
        switch (resError.code) {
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
        alignItems: ["center", "flex-start"],
        px: [1.5, 2],
        py: [2, 3],
        backgroundImage: "url('/images/bg-login.jpg')",
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      <Card
        sx={{
          maxWidth: "100%",
          width: "500px",
          px: [2, 3],
          py: [2, 3],
          height: "fit-content",
          maxHeight: "100%",
          overflowY: "auto",
        }}
      >
        {/* Header Section */}
        <Typography
          variant="h4"
          fontWeight={"bold"}
          align="center"
          gutterBottom
        >
          {t("common.title.login")}
        </Typography>

        {/* Form Section */}
        <form onSubmit={formik.handleSubmit}>
          <Box
            display="flex"
            flexDirection="column"
            gap={1}
            sx={{
              marginTop: isSmallScreen ? 2 : 4,
              backgroundColor: isSmallScreen ? "transparent" : "white",
              borderRadius: isSmallScreen ? 0 : 2,
            }}
          >
            {/* Username Field */}
            <TextField
              fullWidth
              id="username"
              name="username"
              label={t("page.login.username")}
              variant="outlined"
              value={formik.values.username}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.username && Boolean(formik.errors.username)}
              helperText={
                (formik.touched.username && formik.errors.username) || " "
              }
            />

            {/* Password Field */}
            <TextField
              fullWidth
              id="password"
              name="password"
              label={t("page.login.password")}
              type="password"
              variant="outlined"
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.password && Boolean(formik.errors.password)}
              helperText={
                (formik.touched.password && formik.errors.password) || " "
              }
            />

            {/* Submit Button */}
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={!formik.isValid || formik.isSubmitting}
            >
              {t("common.button.login")}
            </Button>
          </Box>
        </form>
        {/* Navigate to signup page */}
        <Typography variant="body2" sx={{ marginTop: 2, textAlign: "center" }}>
          {t("page.login.do-not-have-account-msg")}
          <Link
            to={ERoutePath.SIGNUP}
            style={{ color: "blue", textDecoration: "none" }}
          >
            {t("common.button.register")}
          </Link>
        </Typography>
      </Card>
    </Main>
  );
}
