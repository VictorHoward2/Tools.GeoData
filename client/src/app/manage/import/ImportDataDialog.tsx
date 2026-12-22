import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Box,
  IconButton,
  Typography,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Stepper,
  Step,
  Divider,
  StepLabel,
  Tooltip,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import Papa from "papaparse";
import { CloudUpload, Delete, Info } from "@mui/icons-material";
import { useDropzone } from "react-dropzone";
import mapper from "./mapper.json";
import {
  analyzeSeriDataRows,
  analyzeSeriRows,
  checkMissingSeriDataHeader,
  checkMissingSeriHeader,
  toMappedRows,
} from "./util";
import DataRow from "../../common/DataRow";
import { IRestoreAnalyze, ISeri, ISeriData } from "../../../api/data";
import { fetcher } from "../../../api";
import i18n from "../../../config/i18n";

export interface IImportDataDialogRef {
  openDialog: () => void;
}

enum EImportType {
  SERI = 1,
  SERI_DATA = 2,
}

const steps = [
  i18n.t("page.import-data-dialog.step1"),
  i18n.t("page.import-data-dialog.step2"),
];

interface IProps {}

const CHUNK_SIZE = 2048;

const ImportDataDialog = forwardRef<IImportDataDialogRef, IProps>((_, ref) => {
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);

  const [fileName, setFileName] = useState<string | null>(null);
  const [data, setData] = useState<any[]>([]);
  const [type, setType] = useState<EImportType>(EImportType.SERI_DATA);

  const [activeStep, setActiveStep] = useState<number>(0);

  // Import options
  // Merge seri/seri-data
  const [isMerge, setIsMerge] = useState<boolean>(true);
  // Delete seri-data before insert
  const [isDelete, setIsDelete] = useState<boolean>(false);
  // Init seri before insert
  const [isInit, setIsInit] = useState<boolean>(false);
  const [stopError, setStopError] = useState<boolean>(true);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const cancelRef = useRef<boolean>(false);
  const [analyze, setAnalyze] = useState<
    IRestoreAnalyze & {
      error: number;
    }
  >({
    delete: 0,
    insert: 0,
    reject: 0,
    update: 0,
    error: 0,
  });

  const { invalid, valid, duplicate } = useMemo(() => {
    const result = {
      valid: [],
      invalid: [],
      duplicate: [],
    };
    if (fileName == null) {
      return result;
    }
    return type === EImportType.SERI
      ? analyzeSeriRows(data)
      : analyzeSeriDataRows(data);
  }, [type, data, fileName]);

  const missingHeaders = useMemo(() => {
    if (fileName == null) {
      return [];
    }
    return type === EImportType.SERI
      ? checkMissingSeriHeader(data)
      : checkMissingSeriDataHeader(data);
  }, [type, data, fileName]);

  const onDrop = (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = ({ target }) => {
      if (!target?.result) return;
      // Reset state
      setAnalyze({
        delete: 0,
        error: 0,
        insert: 0,
        reject: 0,
        update: 0,
      });
      setData([]);

      // Parse data
      Papa.parse(target.result as string, {
        header: true,
        skipEmptyLines: true,
        complete: (result) => {
          const data = toMappedRows(
            result.data,
            type === EImportType.SERI
              ? mapper.seriMapper
              : mapper.seriDataMapper
          );
          setData(data);
          if (
            checkMissingSeriHeader(data as ISeri[]).length <
            checkMissingSeriDataHeader(data as ISeriData[]).length
          ) {
            setType(EImportType.SERI);
          } else {
            setType(EImportType.SERI_DATA);
          }
        },
      });
    };
    reader.readAsText(file);
  };

  const handleRemoveFile = () => {
    setFileName(null);
    setData([]);
  };

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
  });

  useImperativeHandle(ref, () => ({
    openDialog: () => {
      setOpen(true);
    },
  }));

  const handleClose = () => {
    setOpen(false);
    setFileName(null);
    setAnalyze({
      delete: 0,
      error: 0,
      insert: 0,
      reject: 0,
      update: 0,
    });
    setData([]);
    setActiveStep(0);
  };

  const upload = async () => {
    cancelRef.current = false;
    setAnalyze({
      delete: 0,
      insert: 0,
      reject: 0,
      update: 0,
      error: 0,
    });
    setIsUploading(true);

    for (let i = 0; i < valid.length; ) {
      if (cancelRef.current) break;

      const chunkData = valid.slice(i, i + CHUNK_SIZE);
      try {
        const promise =
          type === EImportType.SERI
            ? fetcher.importSeries(chunkData as ISeri[], {
                merge: isMerge,
              })
            : fetcher.importSeriData(chunkData as ISeriData[], {
                delete: isDelete,
                initSeri: isInit,
                merge: isMerge,
              });
        const analyze = await promise;
        setAnalyze((ana) => ({
          delete: ana.delete + analyze.delete,
          error: ana.error,
          insert: ana.insert + analyze.insert,
          reject: ana.reject + analyze.reject,
          update: ana.update + analyze.update,
        }));
      } catch (error) {
        if (stopError) break;
        else {
          setAnalyze((ana) => ({
            ...ana,
            error: ana.error + CHUNK_SIZE,
          }));
        }
      }

      i += CHUNK_SIZE;
    }

    setIsUploading(false);
  };

  return (
    <Dialog
      open={open}
      onClose={(_, reason) => {
        if (reason !== "backdropClick" && reason !== "escapeKeyDown") {
          handleClose();
        }
      }}
    >
      <DialogTitle>{t("page.import-data-dialog.title")}</DialogTitle>
      <DialogContent
        sx={{
          width: "600px",
          height: "500px",
          maxWidth: ["83vw", "90vw"],
          maxHeight: "90vh",
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {/* Buttons */}
        <Stack
          direction={"row"}
          justifyContent={"space-between"}
          sx={{
            pt: 0,
            position: "sticky",
            top: 0,
            zIndex: 10,
            backgroundColor: "white",
          }}
        >
          <Button
            disabled={activeStep === 0 || isUploading}
            onClick={() => setActiveStep(0)}
          >
            {t("common.button.back")}
          </Button>
          <Button
            disabled={
              activeStep === 1 || fileName == null || valid.length === 0
            }
            onClick={() => setActiveStep(1)}
          >
            {t("common.button.next")}
          </Button>
        </Stack>
        <Stack sx={{ py: 1 }}>
          {/* Steps */}
          <Box sx={{ width: "100%" }}>
            <Stepper activeStep={activeStep} alternativeLabel>
              {steps.map((label) => (
                <Step key={label}>
                  <StepLabel color="inherit">{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>

          {/* Type and range */}
          <Box sx={{ py: 2 }}>
            {/* Upload range */}
            <Box
              textAlign="center"
              p={[1.5, 2, 3]}
              border={1}
              borderRadius={2}
              borderColor="grey.400"
              sx={{
                display: activeStep === 0 ? "block" : "none",
              }}
            >
              <div {...getRootProps()}>
                <input {...getInputProps()} />
                <Button
                  variant="contained"
                  component="span"
                  startIcon={<CloudUpload />}
                >
                  {t("page.import-data-dialog.upload-csv")}
                </Button>
              </div>
              <Box
                display="flex"
                alignItems="center"
                justifyContent="center"
                mt={0}
                minHeight={"30px"}
              >
                {fileName && (
                  <>
                    {" "}
                    <Typography mr={2}>{fileName}</Typography>
                    <IconButton onClick={handleRemoveFile} color="error">
                      <Delete />
                    </IconButton>
                  </>
                )}
              </Box>
            </Box>
            {/* Type */}
            <FormControl
              fullWidth
              sx={{ mt: 2, display: activeStep === 0 ? "block" : "none" }}
            >
              <InputLabel id="import-type-select">
                {t("page.import-data-dialog.import-type-select")}
              </InputLabel>
              <Select
                labelId="import-type-select"
                label={t("page.import-data-dialog.import-type-select")}
                fullWidth
                type="text"
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                disabled={activeStep !== 0}
              >
                <MenuItem value={EImportType.SERI}>
                  {t("common.constant.import-type.seri")}
                </MenuItem>
                <MenuItem value={EImportType.SERI_DATA}>
                  {t("common.constant.import-type.seri-data")}
                </MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Data warning */}
          {activeStep === 0 && fileName != null && (
            <Box>
              <Typography sx={{ fontWeight: "700" }}>
                {t("page.import-data-dialog.warning")}
              </Typography>
              <Stack direction={"column"}>
                <DataRow
                  header={t("page.import-data-dialog.missing-headers")}
                  data={missingHeaders.join(",")}
                  unit=""
                  headerWidth={120}
                  dataWidth={140}
                />
                <DataRow
                  header={t("page.import-data-dialog.invalid-data")}
                  data={invalid.length}
                  unit={t("common.unit.row")}
                  headerWidth={120}
                  dataWidth={30}
                />
                <DataRow
                  header={t("page.import-data-dialog.duplicate-data")}
                  data={duplicate.length}
                  unit={t("common.unit.row")}
                  headerWidth={120}
                  dataWidth={30}
                />
              </Stack>
            </Box>
          )}

          {/* Data status Result */}
          {activeStep === 0 && fileName != null && (
            <Box sx={{ py: 1 }}>
              <Typography sx={{ fontWeight: "700" }}>
                {t("page.import-data-dialog.analyze")}
              </Typography>
              <Stack direction={"column"}>
                <DataRow
                  header={t("page.import-data-dialog.valid-data")}
                  data={valid.length}
                  unit={t("common.unit.row")}
                  headerWidth={120}
                  dataWidth={30}
                />
              </Stack>
            </Box>
          )}
          {/* Upload options */}
          {activeStep === 1 && (
            <FormGroup>
              <Typography sx={{ fontWeight: "700" }}>
                {t("page.import-data-dialog.options")}
              </Typography>
              <Stack direction={"row"}>
                <Stack sx={{ flex: 1 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={stopError}
                        onChange={(_, checked) => setStopError(checked)}
                        disabled={isUploading}
                      />
                    }
                    label={
                      <Typography display="flex" alignItems="center" gap={1}>
                        {t("page.import-data-dialog.stop-on-error")}
                        <Tooltip
                          title={t(
                            "page.import-data-dialog.remark.stop-on-error"
                          )}
                        >
                          <Info color="secondary" />
                        </Tooltip>
                      </Typography>
                    }
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isMerge}
                        onChange={(_, checked) => setIsMerge(checked)}
                        disabled={isUploading}
                      />
                    }
                    label={
                      <Typography display="flex" alignItems="center" gap={1}>
                        {t("page.import-data-dialog.merge-data")}
                        <Tooltip
                          title={t("page.import-data-dialog.remark.merge-data")}
                        >
                          <Info color="secondary" />
                        </Tooltip>
                      </Typography>
                    }
                  />
                </Stack>
                {type === EImportType.SERI_DATA && (
                  <Stack sx={{ flex: 1 }}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={isDelete}
                          onChange={(_, checked) => setIsDelete(checked)}
                          disabled={isUploading}
                        />
                      }
                      label={
                        <Typography display="flex" alignItems="center" gap={1}>
                          {t("page.import-data-dialog.delete-data")}
                          <Tooltip
                            title={t(
                              "page.import-data-dialog.remark.delete-data"
                            )}
                          >
                            <Info color="secondary" />
                          </Tooltip>
                        </Typography>
                      }
                    />
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={isInit}
                          onChange={(_, checked) => setIsInit(checked)}
                          disabled={isUploading}
                        />
                      }
                      label={
                        <Typography display="flex" alignItems="center" gap={1}>
                          {t("page.import-data-dialog.init-seri")}
                          <Tooltip
                            title={t(
                              "page.import-data-dialog.remark.init-seri"
                            )}
                          >
                            <Info color="secondary" />
                          </Tooltip>
                        </Typography>
                      }
                    />
                  </Stack>
                )}
              </Stack>
            </FormGroup>
          )}

          {/* Upload Result */}
          {activeStep === 1 && (
            <>
              <Divider />
              <Box sx={{ py: 1 }}>
                <Typography sx={{ fontWeight: "700" }}>
                  {" "}
                  {t("page.import-data-dialog.result")}
                </Typography>
                <Stack direction={"column"}>
                  <DataRow
                    header={t("page.import-data-dialog.error")}
                    data={analyze.error}
                    unit={t("common.unit.row")}
                    headerWidth={120}
                    dataWidth={30}
                  />
                  <DataRow
                    header={t("page.import-data-dialog.rejected")}
                    data={analyze.reject}
                    unit={t("common.unit.row")}
                    headerWidth={120}
                    dataWidth={30}
                  />
                  <DataRow
                    header={t("page.import-data-dialog.inserted")}
                    data={analyze.insert}
                    unit={t("common.unit.row")}
                    headerWidth={120}
                    dataWidth={30}
                  />
                  <DataRow
                    header={t("page.import-data-dialog.updated")}
                    data={analyze.update}
                    unit={t("common.unit.row")}
                    headerWidth={120}
                    dataWidth={30}
                  />
                  <DataRow
                    header={t("page.import-data-dialog.deleted")}
                    data={analyze.delete}
                    unit={t("common.unit.row")}
                    headerWidth={120}
                    dataWidth={30}
                  />
                </Stack>
              </Box>
            </>
          )}
        </Stack>
        {activeStep === 1 && (
          <>
            <Divider />
            <Stack sx={{ mt: 2 }}>
              <Button
                fullWidth
                variant="contained"
                color={isUploading ? "error" : "info"}
                onClick={() => {
                  if (isUploading) {
                    cancelRef.current = true;
                  } else {
                    upload();
                  }
                }}
              >
                {isUploading
                  ? t("common.button.stop")
                  : t("common.button.start")}
              </Button>
            </Stack>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          onClick={() => handleClose()}
          color="secondary"
          variant="contained"
          disabled={isUploading}
        >
          {t("common.button.close")}
        </Button>
      </DialogActions>
    </Dialog>
  );
});

export default ImportDataDialog;
