/** Made by .storybook/agent-reading.ts when Storybook starts or is built. */
declare module "virtual:agent-reading" {
  const current: import("../kpi-dashboard").KpiData["current"];
  export default current;
}
