import { WorkbookEditor } from "@/features/spreadsheet/WorkbookEditor";

export default function Home() {
  return (
    <main className="p-2">
      <h1 className="my-5 text-[2rem] font-bold">PivotBash</h1>
      <WorkbookEditor />
    </main>
  );
}
