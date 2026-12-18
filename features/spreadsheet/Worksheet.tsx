import type { Sheet } from "./workbook";

export function Worksheet({ sheet }: { sheet: Sheet }) {
  const columns = sheet.cells[0] ?? [];

  return (
    <table aria-label="Worksheet" style={{ borderCollapse: "collapse" }}>
      <thead>
        <tr>
          <td />
          {columns.map((_, columnIndex) => (
            <th key={columnIndex} scope="col">
              {String.fromCharCode(65 + columnIndex)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sheet.cells.map((row, rowIndex) => (
          <tr key={rowIndex}>
            <th scope="row">{rowIndex + 1}</th>
            {row.map((value, columnIndex) => (
              <td
                key={columnIndex}
                style={{ border: "1px solid #aaa", width: 72, height: 24 }}
              >
                {value === null ? "" : String(value)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}