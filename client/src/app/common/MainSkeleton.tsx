import { Box, CircularProgress, Typography } from "@mui/material";

export default function MainSkeleton() {
  return (
    <Box
      sx={{
        width: "100%",
        flex: 1,
        overflowX: "hidden",
        overflowY: "auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #e0f7fa 0%, #e1f5fe 100%)",
        textAlign: "center",
      }}
    >
      <Box
        component="img"
        src="images/quochuy.svg"
        alt="Logo"
        sx={{
          width: 120,
          height: 120,
          mb: 2,
          animation: "pulse 2s infinite",
        }}
      />

      <Typography
        variant="h6"
        sx={{
          color: "text.primary",
          fontWeight: 500,
          mt: 1,
        }}
      >
        Vui lòng chờ...
      </Typography>

      {/* Loading Spinner */}
      <CircularProgress color="primary" sx={{ mt: 3 }} />

      {/* Pulse animation keyframes */}
      <style>
        {`
          @keyframes pulse {
            0% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.05); opacity: 0.9; }
            100% { transform: scale(1); opacity: 1; }
          }
        `}
      </style>
    </Box>
    // <Skeleton
    //   variant="rectangular"
    //   sx={{
    //     width: "100%",
    //     flex: 1,
    //     overflowX: "hidden",
    //     overflowY: "auto",
    //     boxSizing: "border-box",
    //   }}
    // />
  );
}
