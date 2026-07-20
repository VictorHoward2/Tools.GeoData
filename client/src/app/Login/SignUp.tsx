import React from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { TextField, Button, Typography, Box } from "@mui/material";
import { Link } from "react-router-dom";
import { ERoutePath } from "../../config/route";
import Main from "../common/Main";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { EUserRole } from "../../data";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

// Schema validation using Yup
const validationSchema = Yup.object({
  username: Yup.string()
    .matches(/^\S*$/, "Username cannot contain spaces")
    .min(3, "Username must be between 3 and 20 characters")
    .max(20, "Username must be between 3 and 20 characters")
    .matches(/^[a-zA-Z0-9]{3,20}$/, "Username invalid")
    .required("Username is required"),
  password: Yup.string()
    .min(8, "Password must be at least 8 characters")
    .matches(/[a-z]/, "Password must contain at least one lowercase letter")
    .matches(/[A-Z]/, "Password must contain at least one uppercase letter")
    .matches(/\d/, "Password must contain at least one number")
    .matches(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Password must contain at least one special character"
    )
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password"), ""], "Passwords must match")
    .required("Confirm password is required"),
  email: Yup.string()
    .email("Invalid email format")
    .required("Email is required"),
  phone: Yup.string()
    .matches(
      /^(?:\+84|0)(?:\d{1,3})[-.\s]?\d{3}[-.\s]?\d{4,5}$/,
      "Phone invalid"
    )
    .required("Phone is required"),
  fullname: Yup.string()
    .min(3, "Full name must be between 3 and 20 characters")
    .max(20, "Full name must be between 3 and 20 characters")
    .required("Full name is required"),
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
        toast.success(
          t(
            "Register account successful. Your account will be available util admin confirm it. We will notify..."
          ),
          {
            position: "top-right",
            autoClose: false,
          }
        );
        resetForm();
      } catch (error: any) {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.REGISTER_USERNAME_EXISTED: {
            setErrors({ username: t("error.username-existed") });
            break;
          }
          case EErrorCode.REGISTER_PHONE_EXISTED: {
            setErrors({ phone: t("error.phone-existed") });
            break;
          }
          case EErrorCode.REGISTER_EMAIL_EXISTED: {
            setErrors({ username: t("error.email-existed") });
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

  return (
    <Main>
      <Box sx={{ width: "100%", maxWidth: 400, margin: "auto", padding: 2 }}>
        <Typography variant="h5" component="h1" gutterBottom>
          Create an Account
        </Typography>

        {/* Form submission */}
        <form onSubmit={formik.handleSubmit}>
          {/* Username field */}
          <TextField
            fullWidth
            margin="normal"
            label="Username"
            name="username"
            value={formik.values.username}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.username && Boolean(formik.errors.username)}
            helperText={formik.touched.username && formik.errors.username}
          />

          {/* Password field */}
          <TextField
            fullWidth
            margin="normal"
            label="Password"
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
            label="Confirm Password"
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

          {/* Email field */}
          <TextField
            fullWidth
            margin="normal"
            label="Email"
            name="email"
            type="email"
            value={formik.values.email}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.email && Boolean(formik.errors.email)}
            helperText={formik.touched.email && formik.errors.email}
          />

          {/* Phone field */}
          <TextField
            fullWidth
            margin="normal"
            label="Phone"
            name="phone"
            value={formik.values.phone}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.phone && Boolean(formik.errors.phone)}
            helperText={formik.touched.phone && formik.errors.phone}
          />

          {/* Full Name field */}
          <TextField
            fullWidth
            margin="normal"
            label="Full Name"
            name="fullname"
            value={formik.values.fullname}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.fullname && Boolean(formik.errors.fullname)}
            helperText={formik.touched.fullname && formik.errors.fullname}
          />

          {/* Submit button */}
          <Button
            type="submit"
            fullWidth
            variant="contained"
            color="primary"
            sx={{ marginTop: 2 }}
          >
            Register
          </Button>
        </form>

        {/* Navigate to login page */}
        <Typography variant="body2" sx={{ marginTop: 2, textAlign: "center" }}>
          Already have an account?{" "}
          <Link
            to={ERoutePath.LOGIN}
            style={{ color: "blue", textDecoration: "none" }}
          >
            Login
          </Link>
        </Typography>
      </Box>
    </Main>
  );
};

export default SignUp;
