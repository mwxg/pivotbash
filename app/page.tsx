import { createSheet, Workbook } from "@/features/spreadsheet/workbook";
import { Worksheet } from "@/features/spreadsheet/Worksheet";

export default function Home() {
  const workbook: Workbook = { sheets: [createSheet(10, 8)] };

  return (
    <main className="p-2">
      <h1 className="my-5 text-[2rem] font-bold">PivotBash</h1>
      <Worksheet sheet={workbook.sheets[0]} />
    </main>
  );
}
