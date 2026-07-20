import { Skeleton } from "@mui/material";

export default function MainSkeleton() {
  return (
    <Skeleton
      variant="rectangular"
      sx={{
        width: "100%",
        flex: 1,
        overflowX: "hidden",
        overflowY: "auto",
        boxSizing: "border-box",
      }}
    />
  );
}
