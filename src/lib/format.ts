import { format } from "intl";

export const formatRupiah = (n: number): string => {
  return format("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  })(n);
};