import { kpiData } from "./conformance/kpi-data";
import { checkKpis } from "./kpi-dashboard";

const number = new Intl.NumberFormat();
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeZone: "UTC" });

/** The examples in kpi/reading-savings.json, measured when this Storybook was built. */
export function TokenExamples() {
  const checked = checkKpis(kpiData);
  const current = checked.ok ? checked.current : null;
  if (!current?.products.length) return <p>The examples could not be measured in this build.</p>;
  return (
    <>
      <table>
        <thead>
          <tr>
            <th scope="col">Tokens read to look up the parts of</th>
            <th scope="col">Entries read from the files</th>
            <th scope="col">Lookup command</th>
          </tr>
        </thead>
        <tbody>
          {current.products.map(({ screen, names, files, lookup }) => (
            <tr key={screen}>
              <td>
                {screen.charAt(0).toUpperCase() + screen.slice(1)}: {names.join(", ")}
              </td>
              <td>{number.format(files)}</td>
              <td>{number.format(lookup)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Measured on {date.format(new Date(current.measuredAt))} at 4 characters per token. These are
        estimates of the text that is read, not of a whole session with an assistant.
      </p>
    </>
  );
}
