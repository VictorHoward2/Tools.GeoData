import { useEffect, useRef, useState } from "react";
import { fetcher } from "../../../api";
import Main from "../../common/Main";
import SeriTable, { ISeriTableRow } from "./SeriTable";
import { format } from "date-fns";
import { EDateFormat } from "../../../data";
import SeriDialog, { ISeriDialogRef } from "./SeriDialog";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { SpeedDial, SpeedDialAction, SpeedDialIcon } from "@mui/material";
import { ISeriExposedDetail, ISeriExposedSimple } from "../../../api/data";
import { useAuthContext } from "../../../contexts/useAuthContext";
import { toast } from "react-toastify";
import { Add, Delete, Edit, Replay } from "@mui/icons-material";
import ConfirmDialog, { IConfirmDialogRef } from "../../common/ConfirmDialog";
import useSocketSeriChange from "./useSocketSeriChange";
import ReloadRequiredToast, {
  IReloadToastCategory,
} from "../../common/ReloadRequiredToast";
import i18n from "../../../config/i18n";
import { useTranslation } from "react-i18next";

const TOAST_ID = "update.delete.remove.series";

export default function ManageSeri() {
  const { t } = useTranslation();

  const [series, setSeries] = useState<ISeriExposedDetail[]>([]);

  const editDialogRef = useRef<ISeriDialogRef | null>(null);
  const confirmRemoveDialogRef = useRef<IConfirmDialogRef | null>(null);

  const auth = useAuthContext();
  const [loading, setLoading] = useState<boolean>(false);
  const [speedDialOpen, setSpeedDialOpen] = useState<boolean>(false);

  const [selectedRow, setSelectedRow] = useState<ISeriTableRow | null>(null);

  const { addeds, removeds, updateds } = useSocketSeriChange(series);
  useEffect(() => {
    const has = addeds.length || removeds.length || updateds.length;
    const categories: IReloadToastCategory[] = [
      {
        title: i18n.t("common.component.reload-content.added"),
        values: addeds,
      },
      {
        title: i18n.t("common.component.reload-content.updated"),
        values: updateds,
      },
      {
        title: i18n.t("common.component.reload-content.removed"),
        values: removeds,
      },
    ];

    const component = <ReloadRequiredToast categories={categories} />;

    if (!toast.isActive(TOAST_ID) && has) {
      toast(component, {
        toastId: TOAST_ID,
        type: "info",
        autoClose: false,
        position: "bottom-left",
        closeOnClick: false,
      });
    } else if (toast.isActive(TOAST_ID) && has) {
      toast.update(TOAST_ID, {
        render: component,
        type: "info",
        isLoading: false,
        autoClose: false,
        closeOnClick: false,
      });
    } else if (toast.isActive(TOAST_ID) && !has) {
      toast.dismiss(TOAST_ID);
    }
  }, [addeds, removeds, updateds]);

  useEffect(() => {
    setLoading(true);
    fetcher
      .searchSeri()
      .then((data) => {
        setSeries(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const onSelectedDataChange = (rows: GridRowSelectionModel) => {
    const dialog = editDialogRef.current;
    if (dialog == null) return;
    if (rows.length > 0) {
      const first = rows[0];
      const data = series.find((s) => s._id === first);
      if (data) {
        setSelectedRow(data as ISeriTableRow);
      }
    }
  };

  const handleSeriUpdated = (seri: ISeriExposedSimple, isUpdated: boolean) => {
    if (isUpdated) {
      setSeries(
        series.map((s) => {
          if (s._id === seri._id) {
            return {
              ...s,
              ...seri,
              updatedBy: auth.user,
            };
          }
          return s;
        })
      );
    } else {
      const newSeri: ISeriTableRow = {
        ...seri,
        createdAtDate: format(new Date(seri.createdAt), EDateFormat.FULL_DATE),
        updatedAtDate: format(new Date(seri.updatedAt), EDateFormat.FULL_DATE),
        createdBy: auth.user,
        updatedBy: auth.user,
        createdByName: auth.user?.fullname ?? undefined,
        updatedByName: auth.user?.fullname ?? undefined,
      };
      setSeries([newSeri, ...series]);
    }
  };

  const createSeri = () => {
    editDialogRef.current?.openDialog();
  };

  const updateSeri = () => {
    editDialogRef.current?.openDialog(selectedRow ?? undefined, false);
  };

  const deleteSeri = () => {
    if (selectedRow == null) return;
    confirmRemoveDialogRef.current?.openDialog((confirmed) => {
      if (confirmed) {
        fetcher.removeSeri(selectedRow.value, true).then(() => {
          setSeries((series) =>
            series.filter((s) => s._id !== selectedRow._id)
          );
          setSelectedRow(null);
        });
      }
    });
  };

  const reload = () => {
    setLoading(true);
    setSeries([]);
    setLoading(true);
    fetcher
      .searchSeri()
      .then((data) => {
        setSeries(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Main>
      <SeriTable
        series={series}
        onRowSelectionModelChange={onSelectedDataChange}
        loading={loading}
      />
      <SeriDialog ref={editDialogRef} onUpdated={handleSeriUpdated} />

      <SpeedDial
        ariaLabel="Create new seri"
        sx={{ position: "absolute", bottom: 64, right: 16 }}
        icon={<SpeedDialIcon />}
        open={speedDialOpen}
        onOpen={() => setSpeedDialOpen(true)}
        onClose={() => setSpeedDialOpen(false)}
      >
        <SpeedDialAction
          icon={<Replay color="action" />}
          tooltipTitle={t("page.manage-seri.main.action-reload")}
          onClick={reload}
        />

        <SpeedDialAction
          icon={<Add color="info" />}
          tooltipTitle={t("page.manage-seri.main.action-new-seri")}
          onClick={createSeri}
        />
        {selectedRow != null && (
          <SpeedDialAction
            icon={<Delete color="error" />}
            tooltipTitle={t("page.manage-seri.main.action-delete-seri")}
            onClick={deleteSeri}
          />
        )}
        {selectedRow != null && (
          <SpeedDialAction
            icon={<Edit color="secondary" />}
            tooltipTitle={t("page.manage-seri.main.action-edit-seri")}
            onClick={updateSeri}
          />
        )}
      </SpeedDial>
      <ConfirmDialog
        title={t("page.manage-seri.remove-seri-dialog.title")}
        content={t("page.manage-seri.remove-seri-dialog.content")}
        ref={confirmRemoveDialogRef}
      />
    </Main>
  );
}
