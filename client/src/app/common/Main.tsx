import React from "react";
import { Box, BoxProps } from "@mui/material";

interface IProps extends BoxProps {}
const Main = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  return (
    <Box
      ref={ref}
      {...props}
      sx={{
        width: "100%",
        flex: 1,
        overflowX: "hidden",
        overflowY: "auto",
        boxSizing: "border-box",
        position: "relative",
        ...(props.sx ?? {}),
      }}
    />
  );
});

export default Main;
