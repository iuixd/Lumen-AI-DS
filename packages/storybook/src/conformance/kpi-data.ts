/// <reference types="vite/client" />
import definitions from "../../../../kpi/definitions.json";
import type { KpiData, KpiRecord } from "../kpi-dashboard";

/** Every saved record. A new file in kpi/records/ appears here on its own. */
const records = import.meta.glob<KpiRecord>("../../../../kpi/records/*.json", {
  eager: true,
  import: "default"
});

export const kpiData = { definitions, records: Object.values(records) } as KpiData;
