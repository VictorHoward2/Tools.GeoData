import { useFormik } from "formik";
import * as yup from "yup";
import {
  TextField,
  Button,
  Box,
  Typography,
  useMediaQuery,
  useTheme,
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
    .min(4, i18n.t("validation.username.min", { count: 4 }))
    .max(20, i18n.t("validation.username.max", { count: 20 }))
    .matches(/^[a-zA-Z0-9]{3,20}$/, i18n.t("validation.username.invalid"))
    .required(i18n.t("validation.username.required")),
  password: yup
    .string()
    .matches(/[a-z]/, "Password must contain at least one lowercase letter")
    .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
    .matches(/\d/, "Password must contain at least one number")
    .matches(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Password must contain at least one special character"
    )
    .min(8, i18n.t("validation.password.min", { count: 8 }))
    .required(i18n.t("validation.password.required")),
});

export default function Login() {
  const { t } = useTranslation();
  const auth = useAuthContext();

  // Initialize Formik with validation schema and submit handler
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
            setErrors({ password: t("error.invalidPassword") });
            break;
          }
          case EErrorCode.LOGIN_USERNAME_NOT_FOUND: {
            setErrors({ username: t("error.userNotFound") });
            break;
          }
          case EErrorCode.ACCOUNT_INACTIVE: {
            setErrors({ username: t("error.accountLocked") });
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
    <Main maxWidth="mobile">
      {/* Header Section */}
      <Typography variant="h4" align="center" gutterBottom>
        {t("login.title")}
      </Typography>

      {/* Form Section */}
      <form onSubmit={formik.handleSubmit}>
        <Box
          display="flex"
          flexDirection="column"
          gap={2}
          sx={{
            padding: isSmallScreen ? 2 : 4,
            marginTop: isSmallScreen ? 2 : 4,
            backgroundColor: isSmallScreen ? "transparent" : "white",
            borderRadius: isSmallScreen ? 0 : 2,
            boxShadow: isSmallScreen ? "none" : theme.shadows[3],
          }}
        >
          {/* Username Field */}
          <TextField
            fullWidth
            id="username"
            name="username"
            label={t("login.username")}
            variant="outlined"
            value={formik.values.username}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.username && Boolean(formik.errors.username)}
            helperText={formik.touched.username && formik.errors.username}
          />

          {/* Password Field */}
          <TextField
            fullWidth
            id="password"
            name="password"
            label={t("login.password")}
            type="password"
            variant="outlined"
            value={formik.values.password}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.password && Boolean(formik.errors.password)}
            helperText={formik.touched.password && formik.errors.password}
          />

          {/* Submit Button */}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={!formik.isValid || formik.isSubmitting}
          >
            {t("login.submit")}
          </Button>
        </Box>
      </form>
      {/* Navigate to signup page */}
      <Typography variant="body2" sx={{ marginTop: 2, textAlign: "center" }}>
        Don't have an account?{" "}
        <Link
          to={ERoutePath.SIGNUP}
          style={{ color: "blue", textDecoration: "none" }}
        >
          Register
        </Link>
      </Typography>
    </Main>
  );
}
