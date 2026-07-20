import i18n from "./i18n";

export const datagridI18n = {
  noRowsLabel: i18n.t("data-grid.noRowsLabel"),
  noResultsOverlayLabel: i18n.t("data-grid.noResultsOverlayLabel"),
  errorOverlayDefaultLabel: i18n.t("data-grid.errorOverlayDefaultLabel"),
  toolbarDensity: i18n.t("data-grid.toolbarDensity"),
  toolbarDensityCompact: i18n.t("data-grid.toolbarDensityCompact"),
  toolbarDensityStandard: i18n.t("data-grid.toolbarDensityStandard"),
  toolbarDensityComfortable: i18n.t("data-grid.toolbarDensityComfortable"),
  footerRowSelected: (count: number) =>
    i18n.t("data-grid.footerRowSelected", { count }),
  footerTotalRows: i18n.t("data-grid.footerTotalRows"),
  toolbarExport: i18n.t("data-grid.toolbarExport"),
  toolbarExportCSV: i18n.t("data-grid.toolbarExportCSV"),
  toolbarExportPrint: i18n.t("data-grid.toolbarExportPrint"),
  filterPanelTitle: i18n.t("data-grid.filterPanelTitle"),
  filterOperatorContains: i18n.t("data-grid.filterOperatorContains"),
  filterOperatorEquals: i18n.t("data-grid.filterOperatorEquals"),
//   footerRowsPerPage: i18n.t("data-grid.footerRowsPerPage"),
//   footerTotalVisibleRows: (from: number, to: number, count: number) =>
//     i18n.t("data-grid.footerTotalVisibleRows", { from, to, count }),
};
