import { FileQuestion } from "lucide-react";

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export default function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-7">
      <section>
        <p className="text-sm font-medium text-blue-600">StockFlow Workspace</p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>

        <p className="mt-2 text-sm text-slate-500 sm:text-base">
          {description}
        </p>
      </section>

      <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">
        <div className="rounded-2xl bg-blue-50 p-4 text-blue-600">
          <FileQuestion size={32} strokeWidth={1.6} />
        </div>

        <h2 className="mt-5 text-base font-semibold text-slate-800">
          Check the page address
        </h2>

        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          The URL may be incorrect or the page may have moved. Use the sidebar
          navigation to open an available StockFlow section.
        </p>
      </section>
    </div>
  );
}
