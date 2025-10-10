import api from "./api";

export const fetchTermSummary = async ({ module, cls, year, term, mode }) => {
  const params = { module, class: cls, year };
  if (mode === "term") params.term = term;   // รายเทอมมี term
  // backend ฝั่งเดียวกันรองรับทั้ง term/year ที่ path เดียว
  const { data } = await api.get("/reports/term-summary", { params });
  return data;
};
