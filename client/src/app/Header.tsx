import { Stack } from "@mui/material";
import MenuButton from "./common/MenuButton";

export default function Header() {
  return (
    <>
      <Stack
        direction="row"
        gap={5}
        id="header"
        component="header"
        boxShadow={1}
        sx={{ marginBottom: "1px" }}
        p={1}
      >
        <MenuButton />
        <div className="logo">
          <img src="/images/logo-bchh.png" alt="SVG-2M" />
        </div>
      </Stack>
    </>
  );
}
