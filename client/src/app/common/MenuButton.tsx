import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Drawer,
  List,
  ListItem,
  ListItemText,
  Collapse,
  IconButton,
  Divider,
  Button,
  ListItemIcon,
} from "@mui/material";
import {
  Menu as MenuIcon,
  ExpandLess,
  ExpandMore,
  Logout,
  LocationOnOutlined,
  TimelineOutlined,
  StorageOutlined,
  ManageAccountsOutlined,
  WidgetsOutlined,
  AccountCircleOutlined,
  AddTaskOutlined,
  BackupOutlined,
  DeleteSweepOutlined,
  DeviceThermostatOutlined,
  HistoryOutlined,
  SettingsBackupRestoreOutlined,
  InfoOutlined,
} from "@mui/icons-material";
import useRoute from "../../contexts/useRoute";
import { ERoutePath } from "../../config/route";
import { useTranslation } from "react-i18next";
import { useAuthContext } from "../../contexts/useAuthContext";
import { EUserRole } from "../../data";
import ImportDataDialog, {
  IImportDataDialogRef,
} from "../manage/import/ImportDataDialog";

interface MenuItem {
  title: string;
  path?: string;
  children?: MenuItem[];
  role?: number;
  action?: string;
  icon?: React.ReactNode;
}

const menuItems: MenuItem[] = [
  {
    title: "common.title.home",
    path: ERoutePath.HOME,
    icon: <LocationOnOutlined sx={{ color: "text.warning" }} />,
  },
  {
    title: "common.title.seri-viewer",
    path: ERoutePath.SERI_VIEWER,
    icon: <TimelineOutlined sx={{ color: "text.warning" }} />,
  },
  {
    title: "common.title.seri-heatmap-viewer",
    path: ERoutePath.SERI_HEATMAP_VIEWER,
    icon: <StorageOutlined sx={{ color: "text.warning" }} />,
  },
  {
    title: "common.title.user-viewer",
    path: ERoutePath.USER_VIEWER,
    icon: <AccountCircleOutlined sx={{ color: "text.warning" }} />,
  },
  {
    title: "common.title.management",
    role: EUserRole.ADMIN,
    icon: <WidgetsOutlined sx={{ color: "text.warning" }} />,
    children: [
      {
        title: "common.title.manage-user",
        path: ERoutePath.MANAGE_USER,
        icon: <ManageAccountsOutlined sx={{ color: "text.warning" }} />,
      },
      {
        title: "common.title.manage-seri",
        path: ERoutePath.MANAGE_SERI,
        icon: <DeviceThermostatOutlined sx={{ color: "text.warning" }} />,
      },
      {
        title: "common.title.manage-account",
        path: ERoutePath.MANAGE_ACCOUNT_REQUEST,
        icon: <AddTaskOutlined sx={{ color: "text.warning" }} />,
      },
      {
        title: "common.title.manage-backup",
        path: ERoutePath.MANAGE_BACKUP,
        icon: <BackupOutlined sx={{ color: "text.warning" }} />,
      },
      {
        title: "common.title.manage-data",
        path: ERoutePath.MANAGE_DATA,
        icon: <DeleteSweepOutlined sx={{ color: "error.main" }} />,
      },
      {
        title: "common.title.manage-logs",
        path: ERoutePath.MANAGE_LOGS,
        icon: <HistoryOutlined sx={{ color: "text.warning" }} />,
      },
      {
        title: "common.title.manage-import",
        action: "import",
        icon: <SettingsBackupRestoreOutlined sx={{ color: "text.warning" }} />,
      },
    ],
  },
];

const Sidebar: React.FC = () => {
  const { t } = useTranslation();

  const { config } = useRoute();
  const [openItems, setOpenItems] = useState<{ [key: string]: boolean }>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { logout, user, isLogin } = useAuthContext();
  const importDialogRef = useRef<IImportDataDialogRef | null>(null);

  const items = useMemo(() => {
    return menuItems.map((m): MenuItem => {
      if (m.path === ERoutePath.USER_VIEWER && user) {
        return {
          ...m,
          path: ERoutePath.USER_VIEWER_NAVIGATE.replace(":userId", user._id),
        };
      }
      return m;
    });
  }, [user]);

  useEffect(() => {
    if (!isLogin) {
      setDrawerOpen(false);
    }
  }, [isLogin]);

  useEffect(() => {
    // Expand all items by default
    const expandedItems: { [key: string]: boolean } = {};
    const expandAll = (items: MenuItem[]) => {
      items.forEach((item) => {
        if (item.children) {
          expandedItems[item.title] = true;
          expandAll(item.children);
        }
      });
    };
    expandAll(menuItems);
    setOpenItems(expandedItems);
  }, []);

  const handleAction = (action: string) => {
    switch (action) {
      case "import": {
        importDialogRef.current?.openDialog();
        break;
      }
    }
  };

  const handleToggle = ({ path, title, action }: MenuItem) => {
    if (path || action) {
      setDrawerOpen(false);
      if (action) {
        handleAction(action);
      }
    } else {
      setOpenItems((prev) => ({ ...prev, [title]: !prev[title] }));
    }
  };

  const renderMenu = (items: MenuItem[], level = 0) => {
    return items.map((item, idx) => {
      const hasPermission =
        item.role == null ||
        !!(item.role && user?.role && item.role & user?.role);
      return (
        <>
          {hasPermission ? (
            <React.Fragment key={item.title}>
              <ListItem
                button
                component={item.path ? Link : "div"}
                to={item.path || "#"}
                onClick={() => handleToggle(item)}
                sx={{
                  pl: level * 2,
                  bgcolor: config?.path === item.path ? "#e0e0e0" : "inherit",
                  borderRadius: 1,
                  fontWeight: config?.path === item.path ? "bold" : "normal",
                }}
              >
                {item.icon && (
                  <ListItemIcon
                    sx={{
                      minWidth: "auto",
                      mr: 1,
                      pl: 1,
                      fontSize: 24,
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                )}
                <ListItemText sx={{ px: 1 }} primary={t(item.title)} />
                {item.children ? (
                  openItems[item.title] ? (
                    <ExpandLess />
                  ) : (
                    <ExpandMore />
                  )
                ) : null}
              </ListItem>
              {item.children && (
                <Collapse
                  in={openItems[item.title]}
                  timeout="auto"
                  unmountOnExit
                >
                  <List disablePadding>
                    {renderMenu(item.children, level + 1)}
                  </List>
                </Collapse>
              )}
            </React.Fragment>
          ) : (
            <div key={idx}></div>
          )}
        </>
      );
    });
  };

  return (
    <>
      {isLogin && (
        <IconButton
          onClick={() => setDrawerOpen(true)}
          size="large"
          color="primary"
        >
          <MenuIcon />
        </IconButton>
      )}
      <Drawer
        open={drawerOpen && isLogin}
        onClose={() => setDrawerOpen(false)}
        anchor="left"
        ModalProps={{
          BackdropProps: {
            sx: { backgroundColor: "transparent" },
          },
        }}
        sx={{
          ".MuiPaper-root": {
            marginTop: "74px",
            height: "calc(100vh - 74px)",
          },
        }}
      >
        <List sx={{ p: 1, width: "250px" }}>
          {renderMenu(items)}

          <Divider />

          <Link
            to={"/docs/huong-dan-su-dung.pdf"}
            target="_blank"
            style={{ textDecoration: "none" }}
          >
            <Button
              fullWidth
              sx={{
                display: "flex",
                justifyContent: "flex-start",
                alignItems: "center",
                my: 1
              }}
              startIcon={<InfoOutlined />}
              color="primary"
            >
              {t("common.title.guide")}
            </Button>
          </Link>

          <Divider />

          <Button
            onClick={logout}
            fullWidth
            sx={{
              display: "flex",
              justifyContent: "flex-start",
              alignItems: "center",
              mt: 1,
            }}
            startIcon={<Logout />}
          >
            {t("common.title.logout")}
          </Button>
        </List>
      </Drawer>
      <ImportDataDialog ref={importDialogRef} />
    </>
  );
};

export default Sidebar;
