import { toast } from "react-toastify";
import i18n from "../../config/i18n";

export const showCommonToastError = (errMsgCode: string) => {
  toast.error(i18n.t(errMsgCode), {
    position: "top-right",
    autoClose: 3000,
  });
};
